// Only myocardial tissue is sectioned here, never the great vessels or coronaries.
 cavityG.visible=sub.visible=open&&!vascular;
 cutG.visible=open&&!(mode===1&&glass);
 for(const obj of cutG.children)obj.visible=!vascular||obj===cutWall;
 fade(skin,vascular?(glass?opacity:.29):1);
 fade(anterior,glass?opacity:1);fade(cutMat,glass?.83:1);
 const vesselOpacity=vascular?.34:glass?glassVesselOpacity(opacity):1;
 for(let m of vesselMats)fade(m,vesselOpacity);
 // In the coronary view let the descending aorta and IVC recede over the AV groove.
 if(mode===1&&!open){fade(artery,.998);fade(vena,.998)}
 majorIn.visible=!glass&&!vascular;
 for(const obj of majorIn.children){
   const tag=obj.geometry.attributes.part?.getX(0);
   if(tag===16||tag===15)obj.visible=mode!==1
 }
 coron.visible=!open||mode===1;
 for(let m of [corA,corV])fade(m,mode===1?1:open?.45:1);
 if(mode===1)fade(corV,.998);
 if(vascular){
   fade(cutMat,.62);fade(corA,.998);
   if(glass)fade(anterior,opacity);
 }
 elect.visible=mode===2||mode===3&&state.panel===7;nerves.visible=mode===3;
 flow.visible=(mode===0||mode===2||mode===3)&&state.flow;
 coronaryFlow.visible=mode===1&&state.flow;
}

const ecan=$('ecg'),one=$('beat');
