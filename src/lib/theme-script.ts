export const THEME_STORAGE_KEY = "life-tracker:theme";

/**
 * Script síncrono executado no `<head>` antes da primeira pintura para aplicar
 * a classe `.dark` e `color-scheme` sem flash branco (FOUC).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)},t=localStorage.getItem(k),d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches),r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";if(t==="light"||t==="dark"){var c=d?"#0a0a0a":"#ffffff",m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++)m[i].content=c;}}catch(e){}})();`;
