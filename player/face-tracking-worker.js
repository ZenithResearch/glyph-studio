/* Classic worker: MediaPipe's Wasm loader uses importScripts. All URLs are local. */
'use strict';
importScripts('face-tracking-core.js');
let landmarker=null,initializing=false,lastId=0,lastTimestamp=-1;
onmessage=async({data})=>{
 if(data.type==='init'){
  if(landmarker||initializing)return;initializing=true;
  try{const assets=new URL('tracking-assets/',self.location.href);const {FaceLandmarker,FilesetResolver}=await import(new URL('vision_bundle.mjs',assets));const files=await FilesetResolver.forVisionTasks(assets.href.replace(/\/$/,''));landmarker=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('face_landmarker.task',assets).href,delegate:'CPU'},runningMode:data.mode==='IMAGE'?'IMAGE':'VIDEO',numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5});postMessage({type:'ready'});}catch(error){postMessage({type:'error',message:'Local face model could not start. Run npm run setup:tracking, then retry. '+error.message});}finally{initializing=false;}
 }else if(data.type==='frame'||data.type==='image'){
  const {bitmap,id,timestamp}=data;
  try{if(!landmarker||!Number.isSafeInteger(id)||id<=lastId||!Number.isFinite(timestamp)||timestamp<=lastTimestamp||!bitmap||bitmap.width>640||bitmap.height>640)throw Error('Invalid tracking frame.');lastId=id;lastTimestamp=timestamp;const start=performance.now(),result=data.type==='image'?landmarker.detect(bitmap):landmarker.detectForVideo(bitmap,timestamp),points=GlyphFaceTrackingCore.geometry(result),coefficients=GlyphFaceTrackingCore.coefficients(result);postMessage({type:'result',id,timestamp,...coefficients,landmarks:points,matrix:result.facialTransformationMatrixes?.[0]?.data||null,width:bitmap.width,height:bitmap.height,inferenceMs:performance.now()-start},points?[points.buffer]:[]);}catch(error){postMessage({type:'error',message:'Local face inference failed: '+error.message});}finally{bitmap?.close();}
 }
};
