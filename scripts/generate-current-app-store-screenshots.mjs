import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const template=pathToFileURL(join(root,'scripts','store-screenshot-current-ui.html')).href;
const shots=['02-current-overview.png','03-current-marketplace.png','04-current-history.png','05-current-privacy.png'];
const targets=[
  {dir:'fastlane/screenshots-ios-current/en-US',width:1320,height:2868,ipad:false,prefix:'iPhone 6.9'},
  {dir:'fastlane/screenshots-ios-current/en-US',width:2064,height:2752,ipad:true,prefix:'iPad Pro (13-inch)'},
];
for(const target of targets){
  const out=join(root,target.dir);mkdirSync(out,{recursive:true});
  for(let index=0;index<shots.length;index++){
    execFileSync('npx',['playwright','screenshot','--browser','chromium','--viewport-size',`${target.width},${target.height}`,'--wait-for-timeout','250',`${template}?shot=${shots[index]}&ipad=${target.ipad?'1':'0'}`,join(out,`${target.prefix}-0${index+1}-current-ui.png`)],{cwd:root,stdio:'inherit'});
  }
}
