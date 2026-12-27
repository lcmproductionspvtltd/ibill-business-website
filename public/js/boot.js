// Runs before the page is drawn, so the saved theme never flashes.
(d=>{d.className='js';let t;try{t=localStorage.getItem('theme')}catch{}if(t==='light'||!t&&d.dataset.start){d.dataset.theme='light'}})(document.documentElement);
