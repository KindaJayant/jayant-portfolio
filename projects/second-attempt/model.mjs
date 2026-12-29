// NPCI UPI remitter table, Aug 2025. Millions of attempts, BD %, TD %.
export const banks=[["State Bank of India",5368.74,5.92,0.42],["HDFC Bank Ltd.",1581.09,4.63,0.01],["Bank of Baroda",1369.53,8.5,0.05],["Union Bank of India",1233.2,7.02,0.75],["Punjab National Bank",1131.31,8.61,0.19],["Kotak Mahindra Bank",978.17,7.47,0.13],["Canara Bank",970.63,6.92,0.36],["Axis Bank Ltd.",902.87,5.03,0.02],["ICICI Bank Ltd.",752.78,3.82,0.52],["India Post Payments Bank Limited",674.59,11.15,0.93]];
export const technical=d=>d[1]*d[3]/100;
export const rate=banks.reduce((a,b)=>a+technical(b),0)/banks.reduce((a,b)=>a+b[1],0);
export function forecast({orders,eligible,lift,margin,cost}){
 const exposed=orders*eligible/100;
 const extra=exposed*lift/100;
 return {exposed,extra,net:extra*margin-cost,breakEven:exposed*margin?100*cost/(exposed*margin):null};
}
export function decision(state){
 if(state.captured>1)return 'duplicate';
 if(state.captured===1)return 'paid';
 if(state.pending||!state.confirmed)return 'wait';
 if(state.reason==='technical'&&!state.retried)return 'offer';
 return 'help';
}
