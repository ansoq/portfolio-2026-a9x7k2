(function(){
  "use strict";
  var bar=document.getElementById("bar");
  function onScroll(){bar.classList.toggle("on",window.scrollY>8)}
  onScroll();window.addEventListener("scroll",onScroll,{passive:true});

  // reveal
  var targets=document.querySelectorAll(".hero h1,.hero-row,.meta,.sec-head,.index,.case-head,.facts,.case-body,.gallery,.links,.bg-block,.mail,.reach");
  targets.forEach(function(el){el.classList.add("rv")});
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -8% 0px",threshold:.05});
    targets.forEach(function(el){io.observe(el)});
  }else targets.forEach(function(el){el.classList.add("in")});

  // active nav
  var links={};document.querySelectorAll(".bar nav a").forEach(function(a){links[a.getAttribute("href").slice(1)]=a});
  var secs=["work","background","contact"].map(function(id){return document.getElementById(id)}).filter(Boolean);
  if("IntersectionObserver" in window){
    var so=new IntersectionObserver(function(es){es.forEach(function(e){var a=links[e.target.id];if(a)a.classList.toggle("on",e.isIntersecting)})},{rootMargin:"-45% 0px -50% 0px"});
    secs.forEach(function(s){so.observe(s)});
  }

  // show more
  document.querySelectorAll("[data-more]").forEach(function(b){
    b.addEventListener("click",function(){
      var g=b.closest(".gallery"),open=g.classList.toggle("open");
      b.setAttribute("aria-expanded",open);b.textContent=open?b.dataset.lessLabel:b.dataset.moreLabel;
    });
  });

  // lightbox
  var lb=document.getElementById("lb");if(!lb||!lb.showModal)return;
  var img=lb.querySelector("img"),cap=lb.querySelector(".lb-c"),num=lb.querySelector(".lb-n");
  var list=[],idx=0;
  function show(){var b=list[idx];img.src=b.dataset.full;img.alt=b.dataset.cap;cap.textContent=b.dataset.cap;num.textContent=(idx+1)+" / "+list.length}
  document.querySelectorAll(".zoom").forEach(function(b){
    b.addEventListener("click",function(){
      list=[].slice.call(b.closest(".gallery").querySelectorAll(".zoom"));
      idx=list.indexOf(b);show();lb.showModal();
    });
  });
  function step(d){idx=(idx+d+list.length)%list.length;show()}
  lb.addEventListener("click",function(e){
    var a=e.target.getAttribute&&e.target.getAttribute("data-lb");
    if(a==="close"||e.target===lb||e.target.classList.contains("lb-in"))lb.close();
    else if(a==="prev")step(-1);else if(a==="next")step(1);
  });
  lb.addEventListener("keydown",function(e){if(e.key==="ArrowLeft")step(-1);else if(e.key==="ArrowRight")step(1)});
})();
