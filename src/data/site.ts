export const github = 'https://github.com/white-light-ai'
export const sections = [
  {slug:'about', name:'About'},
  {slug:'journal', name:'Journal'},
  {slug:'open-source', name:'Open source'},
  {slug:'join', name:'Join'},
]
export const colours: Record<string,[string,string]> = {
  index:['#00183e','#f8f5ee'], about:['#0b1017','#ddeaff'],
  'open-source':['#073dd3','#f8f5ee'], journal:['#f8f5ee','#101216'],
  join:['#131328','#fbd9e5'], ideas:['#dce9ff','#061d63'],
  'the-offline-test':['#0b1017','#fffef7'], 'room-to-tinker':['#0d25be','#fffef7'],
  'in-praise-of-undo':['#e9d8c9','#aa100d'],
}
export const essays = Object.values(import.meta.glob('../essays/*.md',{eager:true}))
  .map((m:any) => ({...m.frontmatter, Content:m.Content}))
  .sort((a,b)=>a.order-b.order)
