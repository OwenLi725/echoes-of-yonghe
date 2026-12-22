// Usage from the game directory
// swift scripts/plaque-letters.swift <LXGWWenKaiTC-Medium.ttf> [--check]
// swift scripts/plaque-letters.swift <MaShanZheng-Regular.ttf> --sheet [--check]
// Keep just the outlines used by the boards and prints. No font installation.
import Foundation
import CoreGraphics
import CoreText
import CryptoKit

func stop(_ detail:String) -> Never {
    FileHandle.standardError.write(Data((detail+"\n").utf8))
    exit(1)
}
var args=Array(CommandLine.arguments.dropFirst())
let sheet=args.count>1 && args[1]=="--sheet"
if sheet {args.remove(at:1)}
guard args.count==1 || args.count==2 && args[1]=="--check" else {
    stop("Provide the matching font file and optionally --sheet and --check.")
}
let raw=try Data(contentsOf:URL(fileURLWithPath:args[0]))
let digest=SHA256.hash(data:raw).map{String(format:"%02x",$0)}.joined()
let expected=sheet ? "6d2546bb189c732a8ca29af9e22457b152387d158aa459e4ac2ce1e51788b7fb"
    : "649efd8516f42d36eacc05480d5dbd2713fb28fbd2bbee8ea76fc40875045c49"
guard digest==expected,
      let provider=CGDataProvider(data:raw as CFData),let graphics=CGFont(provider) else {
    stop("Font mismatch. See src/assets/palace/ART.md for source and revision.")
}
let font=CTFontCreateWithGraphicsFont(graphics,512,nil,nil)
let inscriptions=sheet ? ["殿中寻纹","雍和拾音","盘龙衔珠"] : ["寰海尊親","群生仁壽","松風茶亭","昭泰門","雍和門","鼓樓","鐘樓","天機閣","御碑亭","永佑殿","法輪殿","萬福閣","照佛樓","五百羅漢山","雍和宮","福慧雙修","淨域慧因","圓觀並應","永康閣","延綏閣"]
let characters=Set(inscriptions.joined()).sorted()
let glyphs=Array(String(characters).utf16)
var ids=Array(repeating:CGGlyph(0),count:glyphs.count)
guard glyphs.count==characters.count,CTFontGetGlyphsForCharacters(font,glyphs,&ids,glyphs.count) else {
    stop("Missing glyph in the inscription set.")
}
func pt(_ p:CGPoint)->String { "\(Int(round(p.x))) \(Int(round(-p.y)))" }
func round16(_ x:CGFloat)->Double {Double(round(16*x))/16}
var result=[String:[String:Any]]()
for (c,id) in zip(characters,ids) {
    guard let path=CTFontCreatePathForGlyph(font,id,nil),!path.isEmpty else { stop("Missing outline for \(c)") }
    let b=path.boundingBoxOfPath
    var d=""
    path.applyWithBlock { item in
        let line=item.pointee,p=line.points
        switch line.type {
        case .moveToPoint: d+="M"+pt(p[0])
        case .addLineToPoint: d+="L"+pt(p[0])
        case .addQuadCurveToPoint: d+="Q"+pt(p[0])+" "+pt(p[1])
        case .addCurveToPoint: d+="C"+pt(p[0])+" "+pt(p[1])+" "+pt(p[2])
        case .closeSubpath: d+="Z"
        default: stop("Unexpected path")
        }
    }
    result[String(c)]=["x":round16(b.midX),"y":round16(-b.midY),
        "w":round16(b.width),"h":round16(b.height),"d":d]
}
let url=URL(fileURLWithPath:sheet ? "src/assets/palace/printTitles.json" : "src/assets/palace/gilded.json")
let data=try JSONSerialization.data(withJSONObject:result,options:[.sortedKeys])+Data([10])
if args.count==2 {
    if try Data(contentsOf:url) != data { stop("Rebake the palace lettering.") }
} else {
    try data.write(to:url,options:.atomic)
}
print("\(result.count) glyphs for \(inscriptions.count) inscriptions, \(data.count) bytes")
