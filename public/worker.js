/* Draws the 3D opening away from the page's main thread. */
importScripts('three.min.js','scene.js');
let st;onmessage=e=>{const d=e.data;if(!d.cv)return Object.assign(st,d);st=d.st;makeScene(d.cv,st,()=>postMessage('ready')).catch(x=>postMessage('fail '+x))};
