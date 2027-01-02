// A planning estimate calibrated to Hidetaka's reported ~3 minute k92 session.
// No clock, delay or duration requirement is added to gameplay.
import { LANDMARKS, HOME } from '../src/core/axo/openPond.ts';
const oldPlaces=[[340,350,3],[1460,1170,3],[1420,360,3],[330,1120,1],[920,1450,1],[900,850,3]];
const baseline=oldPlaces.flatMap(([x,y,count])=>[
  {x:x-90,y:y+50},...Array.from({length:count},(_,i)=>({x:x+Math.cos(i*Math.PI*2/count)*100,y:y+Math.sin(i*Math.PI*2/count)*100}))
]);
const expanded=LANDMARKS.flatMap(l=>[...(l.friend?[{x:l.x-90,y:l.y+50}]:[]),...l.targets]);
function route(points,start){
  const rest=[...points];let at=start,distance=0;
  while(rest.length){let best=0;for(let i=1;i<rest.length;i++)if(Math.hypot(rest[i].x-at.x,rest[i].y-at.y)<Math.hypot(rest[best].x-at.x,rest[best].y-at.y))best=i;
    const [next]=rest.splice(best,1);distance+=Math.hypot(next.x-at.x,next.y-at.y);at=next;
  }
  return distance/500;
}
const baselineTravel=route(baseline,{x:900,y:850}),expandedTravel=route(expanded,HOME);
const attentionPerDiscovery=(180-baselineTravel)/14;
console.log(JSON.stringify({baselineDiscoveries:14,expandedDiscoveries:48,baselineTravelSeconds:baselineTravel,expandedTravelSeconds:expandedTravel,calibratedAttentionSecondsPerDiscovery:attentionPerDiscovery,estimatedExpandedMinutes:(expandedTravel+48*attentionPerDiscovery)/60,note:'Estimate calibrated to one reported session; real young-child play has not been timed. No forced waits or slower movement.'},null,2));
