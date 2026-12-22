import {it,expect} from "vitest";
import {styleAssets} from "../../scripts/styleAssets.mjs";

it("reads a complete SVG reference and still exposes missing panels on either side",()=>{
  const art="data:image/svg+xml,%3csvg%20fill='url(%23leaf)'%3e%3c/svg%3e";
  const css='a{background:url(../arrival.jpg)}b{mask:url("'+art+'")} c{background:url( lost.jpg )}';
  expect([...styleAssets(css)]).toEqual(["../arrival.jpg",art,"lost.jpg"]);
  expect([...styleAssets("url( 'paper.webp' ) URL(A.PNG)")]).toEqual(["paper.webp","A.PNG"]);
  expect(()=>[...styleAssets('url("unterminated')]).toThrow("Malformed image");
});
