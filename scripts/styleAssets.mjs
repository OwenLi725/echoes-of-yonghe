// The output CSS contains quoted SVG data. Its own paint servers use
// url(%23id) inside the quoted string. Consume the whole generated value
// before looking for another resource on the page.
export function* styleAssets(styles){
  const begin=/\burl\(\s*/gi;
  for(let match;(match=begin.exec(styles));){
    const position=begin.lastIndex;
    const c=styles[position];
    const quote=c==='"'||c==="'"?c:"";
    const start=position+quote.length;
    let end=start;
    while(end<styles.length&&styles[end]!== (quote||")")){
      if(styles[end]==="\\")end++;
      end++;
    }
    let after=end+quote.length;
    while(after<styles.length&&/\s/.test(styles[after]))after++;
    if(styles[after]!==")")throw Error("Malformed image reference near "+position);
    begin.lastIndex=after+1;
    yield styles.slice(start,end).trim();
  }
}
