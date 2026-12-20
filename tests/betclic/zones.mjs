// Exécuter sur ImageData d'origine, avant la conversion en gris.
// Retourne des rectangles Tesseract.js. Une zone est une candidate, jamais une preuve.
export function zonesJaunes({data,width:w,height:h}) {
 const rows=[], out=[]
 for(let y=0;y<h;y++){
  let a=w,b=-1,n=0
  for(let x=Math.floor(w*.74);x<w;x++){
   const k=(y*w+x)*4
   if(data[k]>205 && data[k+1]>164 && data[k+2]<135 && data[k]-data[k+2]>90){
    a=Math.min(a,x);b=x;n++
   }
  }
  if(n<w*.024 || b-a>w*.21 || a<=w*.745)continue
  let r=rows.at(-1)
  if(!r||y-r.end>3)rows.push({start:y,end:y,a,b})
  else {r.end=y;r.a=Math.min(a,r.a);r.b=Math.max(b,r.b)}
 }
 for(const {start,end,a,b} of rows){
  const height=end-start+1,width=b-a+1
  if(height<w*.05||height>w*.15||width<w*.08)continue
  const pad=Math.round(height*.16)
  out.push({left:a+3,top:start+pad,width:width-6,height:height-2*pad})
 }
 return out
}
export function coteLue(raw){
 const s=raw.trim().replace(/\s/g,'')
 return /^\d{1,3}[.,]\d{2}$/.test(s)&&Number(s.replace(',','.'))>=1?Number(s.replace(',','.')):null
}
