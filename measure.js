// アドレスに付いた「?」以降は、流入元を示す utm_ を除いて、計測の前に取り去る。検索語などが送られないようにするため
if(location.search){const u=new URLSearchParams;for(const[k,v]of new URLSearchParams(location.search))if(k.startsWith('utm_'))u.append(k,v);
history.replaceState(null,'',location.pathname+(String(u)?'?'+u:'')+location.hash)}
// アクセス解析（Google アナリティクス）。測定IDは観測庫の サイト設定.json で決まる。公開中の住所でだけ動く。
{const{id,host}=document.currentScript.dataset;if(location.hostname===host){
window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
const no={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};// 広告のための保存と利用は、どの地域でもしない
gtag('consent','default',{...no,analytics_storage:'granted'});
// 欧州経済領域（海外領域を含む）、イギリス、スイスでは、Cookieを使わない
gtag('consent','default',{...no,analytics_storage:'denied',region:'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO AX GF GP MF MQ RE YT GB CH'.split(' ')});
gtag('set','ads_data_redaction',true);gtag('js',new Date());
gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false});
const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);document.head.append(s)}}
