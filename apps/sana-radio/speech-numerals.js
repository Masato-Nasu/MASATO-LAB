// The canonical module is vendored unchanged from SANA-LANGUAGE 23bedbd.
// Keep original glyphs and offsets into the expanded speech separate.
function sanaSpeechPlan(surface){
 const text=String(surface);
 const parts=[];
 let spoken='',cursor=0;
 const tokens=/(?<!\S)[+＋−－-]?[0-9０-９]+(?: +lit-2[ce] +[0-9０-９]+)+[.,!?]*|\S+/gi;
 for(const match of text.matchAll(tokens)){
  const original=match[0];
  const display=original.replace(/ +lit-2([ce]) +/gi,(_,code)=>code.toLowerCase()==='c'?',':'.');
  let reading=SanaNumerals.pronounceText(original,{sana:true});
  // Lexical collision suffixes and identifiers also need SANA digits, not English.
  reading=reading.replace(/[A-Za-z0-9０-９._/-]*[0-9０-９][A-Za-z0-9０-９._/-]*/g,word=>
   /^lit-[a-f0-9]+$/i.test(word)?word:SanaNumerals.pronounceIdentifier(word));
  reading=reading.replace(/-/g,' ').replace(/\s+/g,' ').trim();
  spoken+=text.slice(cursor,match.index);
  parts.push({word:display,reading,index:spoken.length});
  spoken+=reading;
  cursor=match.index+original.length;
 }
 spoken+=text.slice(cursor);
 return {text:spoken,parts};
}
