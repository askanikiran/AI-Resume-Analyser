import sys,json,io,os
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
d=json.loads(sys.stdin.buffer.read())
buf=io.BytesIO()
c=Canvas(buf,pagesize=(595,842))
c.setTitle("ResumeAI | Analysis report")
font="Helvetica"
for path in ["C:/Windows/Fonts/arial.ttf","/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
 if os.path.isfile(path):
  pdfmetrics.registerFont(TTFont("Body",path));font="Body";break
def page():
 global y
 c.setFillColorRGB(.15,.31,.61);c.rect(0,782,595,60,fill=1,stroke=0)
 c.setFillColorRGB(1,1,1);c.setFont("Helvetica-Bold",16);c.drawString(42,806,"resumeai.    /    Analysis report")
 c.setFont(font,9);c.setFillColorRGB(.32,.37,.45);c.drawString(42,25,"Private report   |   ATS estimate only                                      "+str(c.getPageNumber()))
 y=752
def line(s,b=False):
 global y
 size=13 if b else 10
 if b:y-=7
 for row in simpleSplit(str(s),font,size,490):
  while row:
   if y<52:c.showPage();page()
   n=min(120,len(row))
   while n>1 and pdfmetrics.stringWidth(row[:n],font,size)>500:n-=1
   c.setFont(font,size);c.setFillColorRGB(*((.14,.32,.64) if b else (.11,.14,.19)));c.drawString(42,y,row[:n]);row=row[n:];y-=size+6
page()
r=d["result"]
line(d.get("title") or d["fileName"],True);line(d["createdAt"][:10]+"    "+d["_id"])
line(str(r["score"])+" / 100     "+"ATS estimate",True);line("Experience-weighted scoring" if r.get("rubricVersion")==2 else "Earlier scoring rubric");line(r["summary"])
if "previousScore" in d:line("Previous estimate   "+str(d["previousScore"])+" / 100")
for a in r.get("breakdown",[]):
 line('%s     %s / %s'%(a['label'],a['points'],a['max']),True);line(a["detail"])
for k,h in [('strengths','Strengths'),('improvements','Recommendations'),('missingKeywords','Missing keywords')]:
 line(h,True)
 for t in r.get(k,[]) or ['None recorded']:line(t)
line("Writing suggestions",True)
for i,e in enumerate(d.get('edits',[])):
 line(str(i+1)+'. '+e['reason'],True);line('Original   '+e['original']);line('Revision   '+(e['replacement'] or 'Remove duplicate line'))
if not d.get('edits'):line("No saved suggestions.")
for i,v in enumerate(d.get('drafts',[])):
 line("Version "+str(i+1)+"   "+v['date'][:10],True);line("Accepted suggestions   "+(', '.join(str(n+1) for n in v['accepted']) or 'None'))
c.save();sys.stdout.buffer.write(buf.getvalue())
