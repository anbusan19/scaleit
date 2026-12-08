import re, json, math
K=0.5523
def circle(cx,cy,r):
    return (f"M{cx} {cy-r} C{cx+K*r} {cy-r} {cx+r} {cy-K*r} {cx+r} {cy} "
            f"C{cx+r} {cy+K*r} {cx+K*r} {cy+r} {cx} {cy+r} "
            f"C{cx-K*r} {cy+r} {cx-r} {cy+K*r} {cx-r} {cy} "
            f"C{cx-r} {cy-K*r} {cx-K*r} {cy-r} {cx} {cy-r}Z")
def poly(*pts, close=True):
    s="M"+" L".join(f"{x} {y}" for x,y in pts)
    return s+("Z" if close else "")
def rect(x,y,w,h): return f"M{x} {y} H{x+w} V{y+h} H{x}Z"

def tokens(d):
    return re.findall(r"[MLHVQCZ]|-?\d+\.?\d*",d)

def transform(d, fn):
    """fn(x,y)->(x,y) applied to every coordinate; supports M L H V Q C Z absolute."""
    t=tokens(d); out=[]; i=0; cur=(0,0); cmd=None
    def num():
        nonlocal i
        v=float(t[i]); i+=1; return v
    while i<len(t):
        if re.match(r"[A-Z]",t[i]): cmd=t[i]; i+=1
        if cmd=='Z': out.append('Z'); continue
        if cmd in 'ML':
            x,y=num(),num(); cur=(x,y); X,Y=fn(x,y); out.append(f"{cmd}{X:.1f} {Y:.1f}"); 
            if cmd=='M': cmd='L'
        elif cmd=='H':
            x=num(); cur=(x,cur[1]); X,Y=fn(*cur); out.append(f"L{X:.1f} {Y:.1f}")
        elif cmd=='V':
            y=num(); cur=(cur[0],y); X,Y=fn(*cur); out.append(f"L{X:.1f} {Y:.1f}")
        elif cmd=='Q':
            a=(num(),num()); b=(num(),num()); cur=b
            A=fn(*a);B=fn(*b); out.append(f"Q{A[0]:.1f} {A[1]:.1f} {B[0]:.1f} {B[1]:.1f}")
        elif cmd=='C':
            a=(num(),num()); b=(num(),num()); c=(num(),num()); cur=c
            A=fn(*a);B=fn(*b);C=fn(*c); out.append(f"C{A[0]:.1f} {A[1]:.1f} {B[0]:.1f} {B[1]:.1f} {C[0]:.1f} {C[1]:.1f}")
    return ''.join(out)

def bbox(d):
    t=tokens(d); i=0; cmd=None; cur=(0,0); pts=[]
    def num():
        nonlocal i
        v=float(t[i]); i+=1; return v
    while i<len(t):
        if re.match(r"[A-Z]",t[i]): cmd=t[i]; i+=1
        if cmd=='Z': continue
        if cmd in 'ML':
            cur=(num(),num()); pts.append(cur)
            if cmd=='M': cmd='L'
        elif cmd=='H': cur=(num(),cur[1]); pts.append(cur)
        elif cmd=='V': cur=(cur[0],num()); pts.append(cur)
        elif cmd=='Q':
            p0=cur; c=(num(),num()); p1=(num(),num())
            for s in range(0,21):
                u=s/20; pts.append(((1-u)**2*p0[0]+2*(1-u)*u*c[0]+u*u*p1[0],(1-u)**2*p0[1]+2*(1-u)*u*c[1]+u*u*p1[1]))
            cur=p1
        elif cmd=='C':
            p0=cur; c1=(num(),num()); c2=(num(),num()); p1=(num(),num())
            for s in range(0,21):
                u=s/20; a=(1-u)**3;b=3*(1-u)**2*u;c=3*(1-u)*u*u;e=u**3
                pts.append((a*p0[0]+b*c1[0]+c*c2[0]+e*p1[0],a*p0[1]+b*c1[1]+c*c2[1]+e*p1[1]))
            cur=p1
    xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
    return min(xs),min(ys),max(xs),max(ys)

def norm(d):
    x0,y0,x1,y1=bbox(d)
    nd=transform(d,lambda x,y:(x-x0,y-y0))
    return {"w":round(x1-x0,1),"h":round(y1-y0,1),"d":nd}

S={}
# --- human
S['human']=" ".join([circle(20,8,8),
 "M16 18 L9 20 Q4 22 3 28 L1 48 Q1 52 4.5 52 Q8 52 8 48 L10 34 L11 56 L11 94 Q11 100 15 100 L18.5 100 Q19 100 19 96 L19 62 L20 60 L21 62 L21 96 Q21 100 21.5 100 L25 100 Q29 100 29 94 L29 56 L30 34 L32 48 Q32 52 35.5 52 Q39 52 39 48 L37 28 Q36 22 31 20 L24 18 Q20 20 16 18Z"])
# --- giraffe (faces right)
S['giraffe']=("M47 4 L48 0 L50.5 4 L53 3 L54.5 0 L56 4 Q64 6 70 13 L71 17 Q70 20.5 65 20.5 L58 19 L54 24 L53 42 Q58 46 59 54 L59 100 L55 100 L54.5 72 L53 72 L52.5 100 L48 100 L47 68 L28 68 L27 100 L23 100 L22.5 72 L21 72 L20.5 100 L16 100 L15 62 Q12 54 15 50 L36 42 L43 36 L44 10 Q44.5 6 47 4Z")
# --- elephant (faces right)
S['elephant']=("M16 24 Q18 6 40 3 Q56 0 66 6 Q78 6 80 18 L82 24 Q92 26 94 36 L95 58 Q95 66 100 66 L100 70 Q90 72 89 60 L88 40 Q84 36 80 38 L79 44 L79 80 L72 80 L71 66 L68 66 L67 80 L60 80 L59 58 L40 58 L39 80 L32 80 L31 66 L28 66 L27 80 L20 80 L20 56 Q14 50 14 40Z")
# --- door
S['door']=" ".join([rect(0,0,40,100), rect(6,6,28,40), rect(6,54,28,40), circle(33.5,50,2.2)])
# --- double decker bus
dd="M0 6 Q0 0 6 0 H94 Q100 0 100 6 V30 H89 C89 19 71 19 71 30 H29 C29 19 11 19 11 30 H0Z"
wins=[rect(6+i*18.5,7,12,9) for i in range(5)]+[rect(30+i*16,20,11,6) for i in range(3)]
S['doubledecker']=" ".join([dd]+wins+[circle(80,30.5,6.5),circle(20,30.5,6.5)])
# --- statue of liberty
S['liberty']=("M30 0 Q34 5 32 9 L34 11 L33 13 L32 13 L32 38 L36 46 L37 62 L40 80 L40 100 L6 100 L6 80 L10 62 L11 46 L15 40 L15 36 L12 33 L16 32 L15 26 L19 30 L21 24 L23 30 L27 26 L26 32 L30 33 L26 36 L26 40 L29 38 L29 13 L27 13 L26 11 L28 9 Q26 5 30 0Z")
# --- eiffel
S['eiffel']=("M20 0 L22 18 L25 20 L25 26 L27 26 L28 40 L33 60 L40 100 L32 100 L27 86 Q20 72 13 86 L8 100 H0 L7 60 L12 40 L13 26 L15 26 L15 20 L18 18Z "
 +rect(15,38,10,3)+" "+rect(11,56,18,3))
# --- empire state
S['empire']=("M15 0 L16 14 H18 V22 H21 V30 H24 V40 H27 V100 H3 V40 H6 V30 H9 V22 H12 V14 H14Z")
# --- burj
S['burj']=("M12 0 L13 16 L15 20 L15 30 L17 34 L17 46 L19 50 L19 62 L21 66 L21 78 L24 82 L24 100 H0 L0 82 L3 78 L3 66 L5 62 L5 50 L7 46 L7 34 L9 30 L9 20 L11 16Z")
# --- big ben
S['bigben']=("M12 0 L15 14 H17 V26 H20 V100 H4 V26 H7 V14 H9Z "+circle(12,38,4.5)+" "+rect(9,60,6,14))
# --- pyramid
S['pyramid']="M50 0 L100 60 H0Z"
# --- 747
S['plane747']=("M0 21 Q2 15 9 14 L24 13 Q27 9 33 9 H86 L93 0 H98 L96 12 L100 14 V17 L90 20 L86 22 H12 Q2 22 0 21Z "
 "M24 22 H28 V31 H24Z M62 22 H66 V31 H62Z M46 22 H56 V27 H46Z")
# --- blue whale (length axis = width)
S['whale']=("M0 16 Q10 6 30 8 Q55 10 74 16 Q88 20 93 13 L100 0 L98 11 L100 22 L92 18 Q82 26 68 26 Q40 30 22 26 L40 27 L47 36 L34 28 Q8 26 0 16Z")
# --- goal
S['goal']="M0 0 H100 V33 H96 V4 H4 V33 H0Z"
S['tennisnet']="M0 0 H100 V30 H96 V8 H4 V30 H0Z"
# --- bottle
S['bottle']="M9 0 H16 V4 H15.5 V30 Q25 40 25 54 V96 Q25 100 21 100 H4 Q0 100 0 96 V54 Q0 40 9.5 30 V4 H9Z"
# --- can
S['can']=" ".join(["M3 3 Q3 0 6 0 H48 Q51 0 51 3 L54 9 V91 L51 97 Q51 100 48 100 H6 Q3 100 3 97 L0 91 V9Z", rect(14,22,26,3), circle(27,12,3)])
# --- basketball
S['basketball']=" ".join([circle(50,50,50), rect(48.5,0,3,100), rect(0,48.5,100,3), "M17 14 Q38 50 17 86 L20.5 88.5 Q43 50 20.5 11.5Z","M83 14 Q62 50 83 86 L79.5 88.5 Q57 50 79.5 11.5Z"])
# --- soccer ball
pent=poly((50,32),(67,44.5),(60.5,64.5),(39.5,64.5),(33,44.5))
S['soccerball']=" ".join([circle(50,50,50),pent])
# --- bowling pin
S['bowlingpin']=("M19 0 Q26 0 26 9 Q26 17 22.5 22 Q22 26 25 29 Q35 40 36.5 64 Q38 86 33 98 Q32 100 30 100 H8 Q6 100 5 98 Q0 86 1.5 64 Q3 40 13 29 Q16 26 15.5 22 Q12 17 12 9 Q12 0 19 0Z "+rect(8,45,22,3))
# --- pencil
S['pencil']="M0 5 L10 0 H80 V10 H10Z M83 0 H90 V10 H83Z M93 0 H100 V10 H93Z"
# --- washington monument
S['washington']="M6 0 L10 9 L11 100 H1 L2 9Z"
# --- opera house
S['opera']=("M0 54 L8 34 Q18 12 32 0 Q38 24 36 54Z M37 54 Q39 28 50 17 Q60 11 74 20 Q72 40 68 54Z M70 54 Q73 34 83 26 Q94 28 100 40 L100 54Z")
out={k:norm(v) for k,v in S.items()}
js="/**\n * Original ScaleIt silhouettes: clean outlines with solid fills. Each shape's\n * bounding box fills its viewBox so the measured axis spans the full edge.\n * Shapes are filled with the even-odd rule; holes add detail. Contains no\n * dimensions. Generated from hand-authored paths (bounding boxes tightened).\n */\nexport type Silhouette = { w: number; h: number; d: string };\n\nexport const SILHOUETTES: Record<string, Silhouette> = {\n"
for k,v in out.items():
    js+=f"  {k}: {{ w: {v['w']}, h: {v['h']}, d: '{v['d']}' }},\n"
js+="};\n\nexport function getSilhouette(assetId: string): Silhouette {\n  const s = SILHOUETTES[assetId];\n  if (!s) throw new Error(`Missing silhouette: ${assetId}`);\n  return s;\n}\n"
open('src/client/assets/silhouettes.ts','w').write(js)
# contact sheet
sheet='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="760"><rect width="100%" height="100%" fill="#f8f7f2"/>'
for i,(k,v) in enumerate(out.items()):
    kk=110/max(v['w'],v['h']); cx=(i%6)*165+20; cy=(i//6)*170+16
    fill='#b8c9ef' if k in('human','door','bottle') else '#f5bea8'
    sheet+=f'<g transform="translate({cx},{cy}) scale({kk})"><path fill-rule="evenodd" d="{v["d"]}" fill="{fill}" stroke="#c98b6f" stroke-width="{1.5/kk}"/></g><text x="{cx}" y="{cy+130}" font-size="12" font-family="sans-serif">{k}</text>'
sheet+='</svg>'
open('/tmp/scaleit-silhouette-sheet.svg','w').write(sheet)
print({k:(v['w'],v['h']) for k,v in out.items()})
