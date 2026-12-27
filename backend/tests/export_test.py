import sys, pathlib,io
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from export import pdf,word,changes
import pymupdf as fitz
from docx import Document
a='Built teh dashboard for student teams.'
b='Built the dashboard for student teams.'
e=list(changes(a,b))
d=Document()
d.add_paragraph().add_run(a).bold=True
raw=io.BytesIO();d.save(raw)
doc=Document(io.BytesIO(word(raw.getvalue(),e)))
assert doc.paragraphs[0].text==b and doc.paragraphs[0].runs[0].bold
print("docx pass")
d=fitz.open();p=d.new_page();p.insert_text((50,80),a);p.insert_text((50,105),"Other line")
raw=d.tobytes()
out=fitz.open(stream=pdf(raw,e),filetype='pdf')
assert b in out[0].get_text() and out[0].search_for(b)[0].tl==p.search_for(a)[0].tl
try: pdf(raw,[(a,b*3)])
except ValueError: pass
else: raise AssertionError()
print("pdf pass")

# A correction can span multiple text runs, including inside a table.
d=Document()
p=d.add_table(1,1).cell(0,0).paragraphs[0]
p.add_run("Developed ").bold=True
p.add_run("bad")
p.add_run("word")
p.add_run(" with Python").italic=True
raw=io.BytesIO();d.save(raw)
out=Document(io.BytesIO(word(raw.getvalue(),[("Developed badword with Python","Developed tools with Python")])))
p=out.tables[0].cell(0,0).paragraphs[0]
assert p.text=="Developed tools with Python"
assert p.runs[0].bold and p.runs[-1].italic
print("multi-run table cell pass")

d=fitz.open();p=d.new_page()
p.insert_text((50,80),"Built tools.")
p.insert_text((50,120),"Developed an internal tool for managing project status.")
raw=d.tobytes()
edits=[("Built tools.","Built testing tools.")]
out=fitz.open(stream=pdf(raw,edits),filetype="pdf")
assert out[0].search_for("Built testing tools.")[0].tl==p.search_for("Built tools.")[0].tl
p.draw_rect((115,70,130,90))
try: pdf(d.tobytes(),edits)
except ValueError: pass
else: raise AssertionError("overlap was allowed")
print("column growth and collision checks pass")

try: list(changes("Same\nSame","Same"))
except ValueError: pass
else: raise AssertionError("ambiguous removal allowed")
sample=pathlib.Path(__file__).resolve().parents[2]/"Sample.pdf"
if sample.exists():
    raw=sample.read_bytes()
    edits=[("Built teh dashboard for customers using React.","Built the dashboard for customers using React."),
           ("Responsible for developing a application for the team.","Developed an application for the team."),
           ("Worked on building a web application using TypeScript.","Built a web application using TypeScript.")]
    out=fitz.open(stream=pdf(raw,edits),filetype="pdf")
    src=fitz.open(stream=raw,filetype="pdf")
    assert len(out)==len(src)
    for old,new in edits:
        assert out[0].search_for(new)[0].tl==src[0].search_for(old)[0].tl
        assert old not in out[0].get_text()
    print("three sample PDF edits pass")
