import assert from "node:assert/strict";
import {createServer} from "vite";
import {chromium} from "file:///C:/Users/mikem/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs";
import {writeFile} from "node:fs/promises";
import {moveRating} from "./src/moveRating.ts";
for(const [loss,label] of [[0,"Best"],[1,"Excellent"],[19,"Excellent"],[20,"Good"],[49,"Good"],[50,"Inaccuracy"],[99,"Inaccuracy"],[100,"Mistake"],[199,"Mistake"],[200,"Blunder"]])
  assert.equal(moveRating({loss,matches:loss===0}).label,label);
await writeFile(".tmp/grade.html",'<html><body><div id="root"></div><script type="module" src="/.tmp/grade.tsx"></script></body></html>');
await writeFile(".tmp/grade.tsx",`import React from "react";import {createRoot} from "react-dom/client";import {GameReview} from "../src/GameReview";
import "../src/styles.css";import "../src/arena.css";import "../src/ui-colors.css";
createRoot(document.querySelector("#root")).render(<div className="app-shell" data-screen="review"><GameReview pgn="1. f3 e5 2. g4 Qh4#" opponentKind={location.hash.slice(1)} playerName="Ada" opponent="Max" color="b" theme="classic-2d" light="#ede4cf" dark="#597d65" opponentElo={1200} onClose={()=>{}}/></div>)`);
const server=await createServer({server:{host:"127.0.0.1",port:0,open:false}});
let browser;
try {
 await server.listen();
 browser=await chromium.launch(process.env.BRAVE_PATH ? {executablePath:process.env.BRAVE_PATH} : {channel:"msedge"});
 for (const kind of ["bot","human"]) {
  const page=await browser.newPage();
  page.setDefaultTimeout(9000);
  page.on('pageerror',console.error);
  await page.goto(server.resolvedUrls.local[0]+".tmp/grade.html#"+kind);
  await page.locator(".review-moves .rating-blunder").first().waitFor({state:"attached"});
  for(const [width,height] of [[1440,900],[1366,720],[390,844]]){
   await page.setViewportSize({width,height});
   await page.getByRole("button",{name:"Accuracy",exact:true}).click();
   await page.getByRole("button",{name:/White · Blunder/}).click();
   await page.locator(".review-piece-rating.rating-blunder").waitFor();
   await page.getByText(/Allowed checkmate/).first().waitFor();
   const box=await page.locator(".chessboard").boundingBox();
   assert(box.y>=0 && box.y+box.height<=height+1,JSON.stringify(box));
   await page.getByRole("button",{name:"Accuracy",exact:true}).click();
   await page.locator(".advantage-chart button").last().click();
   await page.locator(".review-piece-rating.rating-best").waitFor();
  }
  console.log("PASS",kind);
  await page.close();
 }
} finally {await browser?.close();await server.close()}
