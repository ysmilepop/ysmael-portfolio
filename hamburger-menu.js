const menuToggle = document.getElementById('menu-toggle');
const menu = document.getElementById('menu');
const menuLinks = menu.querySelectorAll('a');

// Toggle menu on hamburger click
menuToggle.addEventListener('click', () => {
    menu.classList.toggle('active');
});

// Close menu when a menu link is clicked
menuLinks.forEach(link => {
    link.addEventListener('click', () => {
        menu.classList.remove('active');
    });
});

// Close menu when clicking/tapping outside
document.addEventListener('click', (event) => {
    const isClickInsideMenu = menu.contains(event.target);
    const isClickOnToggle = menuToggle.contains(event.target);

    if (!isClickInsideMenu && !isClickOnToggle) {
        menu.classList.remove('active');
    }
});


