/** Runs before first paint, so the page never flashes the wrong theme. */
export const THEME_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem("training-tracker:theme")}catch(e){}document.documentElement.dataset.theme=t==="Dark"||(t!=="Light"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"})()`;
