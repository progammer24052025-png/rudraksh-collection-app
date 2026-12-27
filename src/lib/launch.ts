/**
 * Runs in <head> before the first paint: decides whether the Uttarayan launch
 * (components/uttarayan-launch.tsx) plays, and whether it is the daytime or
 * the after-sunset version, by marking <html data-launch="day|evening">.
 * Daytime is 7:00 to 18:15 on the customer's own clock.
 */
/** Set once the Uttarayan launch has played in this visit. */
export const LAUNCH_SEEN_KEY = "rc-launch-seen";

export const LAUNCH_BOOT_SCRIPT = `(function(){try{var h=document.documentElement;if(h.getAttribute("data-festival")!=="uttarayan")return;if(sessionStorage.getItem("${LAUNCH_SEEN_KEY}"))return;if(/^\\/(admin|invoice|api|rail-preview)/.test(location.pathname))return;if(navigator.webdriver||/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent))return;var d=new Date(),m=d.getHours()*60+d.getMinutes();h.setAttribute("data-launch",m>=420&&m<1095?"day":"evening")}catch(e){}})();`;
