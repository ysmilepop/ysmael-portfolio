  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate');
      } else{
        entry.target.classList.remove('animate');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.insurance-website').forEach(el => {
    observer.observe(el); 
  });

    document.querySelectorAll('.restroom-mobile').forEach(el => {
    observer.observe(el); 
  });

    document.querySelectorAll('.dailyPenny-website').forEach(el => {
    observer.observe(el);
    })

    document.querySelectorAll('.portfolio-website').forEach(el => {
    observer.observe(el); 
  });