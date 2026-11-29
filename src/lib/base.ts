// The site can be served from a custom domain ("/") or from GitHub's project path ("/EduResource/").
// index.html sets a <base href> at load time; everything else reads it from here.
export const BASE = document.querySelector('base')?.getAttribute('href') || '/'
