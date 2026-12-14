// Astro and the Pages request handler share the same field limits.
export const intake = {
  join:[
    {key:'name',label:'Your name',type:'text',auto:'name',min:1,max:80},
    {key:'email',label:'Email',type:'email',auto:'email',min:3,max:254},
    {key:'focus',label:'What would you like to contribute?',type:'text',min:6,max:160,hint:'A craft, a problem or a part of the experience you want to improve.'},
    {key:'work',label:'Show one thing you made.',min:40,max:1200,hint:'What problem did it solve? Describe your part and what changed for the person using it.'},
    {key:'link',label:'Link to your work',type:'url',min:0,max:500,hint:'A public example is welcome. A clear description is enough for private work.'},
    {key:'decision',label:'What trade-off did you make?',min:35,max:900,hint:'Describe two choices you considered and why you picked one.'}
  ],
  ideas:[
    {key:'task',label:'What do you wish you could do?',type:'text',min:8,max:180,hint:'For example, find a spoken phrase in hours of my recordings.'},
    {key:'device',label:'Which device would you use?',type:'text',min:2,max:120,hint:'A rough description is enough, like an older Android phone.'},
    {key:'friction',label:'What gets in the way today?',min:20,max:1200,hint:'Walk through the last time you tried. What would a better result look like?'},
    {key:'email',label:'Email',type:'email',auto:'email',min:0,max:254,hint:'Only if you’d like to be contacted about the idea.'}
  ]
}
export function review(kind,body){
  const data={},errors={}
  for(const {key,label,min,max,type} of intake[kind]){
    const value=typeof body[key]==='string'?body[key].trim():''
    if(!value&&!min)continue
    data[key]=value
    if(!value)errors[key]='Please fill in this field.'
    else if(value.length<min)errors[key]='Please use at least '+min+' characters.'
    else if(value.length>max)errors[key]='Please keep this under '+(max+1)+' characters.'
    else if(type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value))errors[key]='Enter a complete email address.'
    else if(type==='url'){
      try{
        const u=new URL(value)
        if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error()
      }catch{errors[key]='Use a public link starting with https:// or http://.'}
    }else if(!type && (new Set(value.toLowerCase().replace(/\s/gu,'')).size<6||/^https?:\/\/\S+$/i.test(value))){
      errors[key]='Add some detail in your own words.'
    }
  }
  if(kind==='join'&&data.work && data.work.toLowerCase()===data.decision.toLowerCase()){
    errors.decision='Describe a specific choice you made while doing this work.'
  }
  return {data,errors}
}
