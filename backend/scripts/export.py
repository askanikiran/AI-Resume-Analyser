import sys,io,json,base64,difflib,zipfile

def changes(old,new):
    a,b=old.splitlines(),new.splitlines()
    for tag,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=True).get_opcodes():
        if tag=="equal": continue
        if tag!="delete" and j-i!=l-k: raise ValueError()
        for n in range(i,j):
            before=a[n].strip()
            after="" if tag=="delete" else b[k+n-i].strip()
            if before!=after:
                if not before or sum(x.strip()==before for x in a)>1: raise ValueError()
                yield before,after

def word(raw,edits):
    from lxml import etree as et
    tag="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    out=io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(raw)) as z,zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED) as dest:
        if sum(i.file_size for i in z.infolist())>50000000: raise ValueError()
        doc=et.fromstring(z.read("word/document.xml"),et.XMLParser(resolve_entities=False,no_network=True))
        if doc.getroottree().docinfo.doctype: raise ValueError()
        groups=[list(p.iter(tag+"t")) for p in doc.iter(tag+"p")]
        # Resolve against the untouched document so earlier replacements
        # cannot accidentally become targets of later edits.
        targets=[]
        for old,new in edits:
            hits=[]
            for group in groups:
                s="".join(t.text or "" for t in group)
                if s.strip()==old: hits.append((group,s))
            if len(hits)!=1: raise ValueError()
            group,s=hits[0]
            targets.append((group,s,s.replace(old,new,1)))
        for group,s,target in targets:
            # Keep every run, style, paragraph property and relationship.
            # Map each source character to its text node before editing.
            owners=[n for n,node in enumerate(group) for _ in (node.text or "")]
            chunks=[[] for _ in group]
            for op,i,j,k,l in difflib.SequenceMatcher(None,s,target,autojunk=False).get_opcodes():
                if op=="delete": continue
                if op=="insert":
                    owner=owners[i-1] if i else owners[0]
                    chunks[owner].append(target[k:l])
                else:
                    for offset,c in enumerate(target[k:l]):
                        chunks[owners[i+min(offset,j-i-1)]].append(c)
            for node,chunk in zip(group,chunks):
                value="".join(chunk)
                if value!=(node.text or ""):
                    node.text=value
                    node.set("{http://www.w3.org/XML/1998/namespace}space","preserve")
            if "".join(t.text or "" for t in group)!=target: raise ValueError()
        for name in z.namelist():
            dest.writestr(name,et.tostring(doc,encoding="UTF-8",xml_declaration=True) if name=="word/document.xml" else z.read(name))
    return out.getvalue()

def pdf(raw,edits):
    import pymupdf as fitz
    doc=fitz.open(stream=raw,filetype="pdf")
    if len(doc)>30 or doc.is_encrypted: raise ValueError()
    names={"Helvetica":"helv","Helvetica-Bold":"hebo","Helvetica-Oblique":"heit","Times-Roman":"tiro","Times-Bold":"tibo","Courier":"cour"}
    spans=[(p,s) for p in doc for b in p.get_text("dict",flags=0)["blocks"] for line in b.get("lines",[]) for s in line["spans"] if line["dir"]==(1.,0.)]
    # Permit growth only within an existing text column. Keep the font,
    # baseline and size fixed. Exclude neighboring text, images and drawings.
    obstacles={}
    for page in doc:
        boxes=[fitz.Rect(b[:4]) for b in page.get_text("blocks") if b[6]==1]
        boxes.extend(fitz.Rect(d["rect"])+(-1,-1,1,1) for d in page.get_drawings())
        obstacles[page.number]=boxes
    all_spans=spans.copy()
    pending={}
    if any(page.first_annot is not None and any(a.type[0]==fitz.PDF_ANNOT_REDACT for a in page.annots()) for page in doc): raise ValueError()
    for old,new in edits:
        hits=[(p,s) for p,s in spans if s["text"].strip()==old]
        if len(hits)!=1: raise ValueError()
        p,s=hits[-1];spans.remove((p,s))
        rect=fitz.Rect(s["bbox"])
        font=names.get(s["font"])
        if new:
            if not font or not new.isascii(): raise ValueError()
            width=fitz.get_text_length(new,fontname=font,fontsize=s["size"])
            right=s["origin"][0]+width
            if right>rect.x1+0.1:
                column=max(t["bbox"][2] for page,t in all_spans
                           if page.number==p.number and abs(t["bbox"][0]-rect.x0)<2
                           and t["font"]==s["font"] and abs(t["size"]-s["size"])<0.1)
                if right>min(column,p.rect.x1)+0.1: raise ValueError()
                extra=fitz.Rect(rect.x1,rect.y0,right+2,rect.y1)
                if any(extra.intersects(box) for box in obstacles[p.number]): raise ValueError()
                if any(page.number==p.number and extra.intersects(fitz.Rect(t["bbox"]))
                       for page,t in all_spans if t is not s): raise ValueError()
        rect.y0+=rect.height*.35
        rect.y1-=rect.height*.35
        p.add_redact_annot(rect,fill=False,cross_out=False)
        pending.setdefault(p.number,[]).append((s,font,new))
    for number,items in pending.items():
        page=doc[number]
        page.apply_redactions(images=0,graphics=0)
        for s,font,new in items:
            if new: page.insert_text(s["origin"],new,fontname=font,fontsize=s["size"],color=fitz.sRGB_to_pdf(s["color"]))
    result=doc.tobytes(garbage=4,deflate=True)
    from collections import Counter
    words=lambda d:Counter(w[4] for p in d for w in p.get_text("words"))
    expected=words(fitz.open(stream=raw,filetype="pdf"))
    for old,new in edits:
        expected.subtract(old.split());expected.update(new.split())
    if words(fitz.open(stream=result,filetype="pdf"))!=expected: raise ValueError()
    return result

if __name__=="__main__":
    data=json.loads(sys.stdin.buffer.read())
    changeset=list(changes(data["original"],data["text"]))
    raw=base64.b64decode(data["raw"])
    sys.stdout.buffer.write((pdf if data["pdf"] else word)(raw,changeset) if changeset else raw)
