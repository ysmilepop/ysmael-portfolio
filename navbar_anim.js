document.addEventListener("DOMContentLoaded", function () {
    const range = 100; // Distance in pixels to trigger the movement
    const animationTimeouts = new Map();

    document.addEventListener("mousemove", parallax);

    function parallax(e) {
        document.querySelectorAll(".skills-link").forEach(function (move) {
            const moving_value = move.getAttribute("data-value");

            const rect = move.getBoundingClientRect();
            const elementX = rect.left + rect.width / 2;
            const elementY = rect.top + rect.height / 2;

            const distance = Math.sqrt(
                Math.pow(e.clientX - elementX, 2) + Math.pow(e.clientY - elementY, 2)
            );

            if (distance < range) {
                clearTimeout(animationTimeouts.get(move));
                move.style.transition = "transform 0.1s ease";
                const x = (e.clientX - elementX) * moving_value / 100;
                const y = (e.clientY - elementY) * moving_value / 100;
                move.style.transform = `translate(${x}px, ${y}px)`;
            } else {
                if (move.style.transform !== "translate(0px, 0px)") {
                    const timeout = setTimeout(() => {
                        move.style.transition = "transform 0.4s ease";
                        move.style.transform = "translate(0px, 0px)";
                    }, 100);
                    animationTimeouts.set(move, timeout);
                }
            }
        });
    }
});
