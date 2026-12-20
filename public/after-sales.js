export const requestStages={
  received:'Received',review:'In review',assessment:'Site assessment',quote:'Quote and scope confirmed',scheduled:'Installation scheduled',installed:'Installed',closed:'Closed'
};
export const evidenceKinds={label:'Equipment label',runtime:'Runtime screenshot',invoice:'Paid itemised invoice',payment:'Payment receipt',warranty:'Warranty document'};
export const evidenceStates={pending:'Pending review',reviewed:'Reviewed',insufficient:'More information needed'};
export function evidenceType(array,mime){
  const bytes=new Uint8Array(array);
  const starts=(...signature)=>signature.every((byte,index)=>bytes[index]===byte);
  return (mime==='image/jpeg'&&starts(255,216,255))||
    (mime==='image/png'&&starts(137,80,78,71,13,10,26,10))||
    (mime==='application/pdf'&&starts(37,80,68,70,45));
}
export function evidenceFilename(kind,mime){
  const extensions={'image/jpeg':'jpg','image/png':'png','application/pdf':'pdf'};
  return kind+'.'+extensions[mime];
}
export const uploadLimit=4*1024*1024;
