'use strict'
;(function(){
 function resume(){
  try{
   document.getElementById('continue').hidden=localStorage.getItem('JL1-LastStop')!=='yes'
  }catch{}
 }
 resume()
 window.addEventListener('pageshow',resume)
})()
