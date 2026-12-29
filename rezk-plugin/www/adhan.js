var exec=require("cordova/exec");
var call=function(a,args){return new Promise(function(ok,no){exec(ok,no,"RezkAdhan",a,args||[])})};
module.exports={save:function(n,b){return call("save",[n,b])},schedule:function(l){return call("schedule",[l])},setup:function(){return call("setup")}};
