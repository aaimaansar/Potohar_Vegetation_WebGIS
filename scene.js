// The drawn landscape above the map, the rain and the flying leaves.
// Nothing here changes the data, the landscape only follows the NDVI value it is given.

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// calls step(0..1) until the time is over, a new tween with the same key replaces the old one
const tweens = {};
function tween(key, duration, step) {
    if (tweens[key]) {
        tweens[key]();
    }
    if (reducedMotion.matches || !duration) {
        step(1);
        return;
    }
    const start = performance.now();
    let frame = 0;
    let timer = 0;
    const stop = function () {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        delete tweens[key];
    };
    const run = function (now) {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        if (t === 1) {
            stop();
        } else {
            frame = requestAnimationFrame(run);
        }
        step(t);
    };
    tweens[key] = stop;
    frame = requestAnimationFrame(run);
    // browsers pause animation frames in hidden tabs, the end state must still be reached
    timer = setTimeout(function () { stop(); step(1); }, duration + 150);
}

function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
}

// ---------- landscape ----------

const scene = (function () {
    const svg = document.getElementById('scene');

    const shapes = {
        pine: '<path class="trunk" d="M-1.5 0h3v-8h-3z"/><path class="leaf dark" d="M-11 -6L0 -24L11 -6z"/><path class="leaf dark" d="M-9 -16L0 -33L9 -16z"/><path class="leaf dark" d="M-6 -26L0 -40L6 -26z"/>',
        tree: '<path class="trunk" d="M-2 0h4l-1 -16h-2z"/><circle class="leaf" cx="-8" cy="-19" r="8"/><circle class="leaf" cx="8" cy="-19" r="8"/><circle class="leaf light" cx="0" cy="-26" r="10"/>',
        bush: '<circle class="leaf" cx="-6" cy="-4" r="6"/><circle class="leaf" cx="6" cy="-4" r="6"/><circle class="leaf light" cx="0" cy="-8" r="7"/>',
        grass: '<path class="blade" d="M-4 0Q-5 -8 -9 -11M0 0Q0 -9 1 -14M4 0Q5 -7 9 -10"/>',
        flower: '<path class="blade" d="M0 0Q1 -7 0 -12"/><circle class="petal" cx="0" cy="-15" r="4"/><circle class="heart" cx="0" cy="-15" r="1.6"/>'
    };

    // hill, position on the hill, shape, size, greenness at which it starts to grow
    const plants = [
        [0, 28, 'pine', 0.6, 0.45], [0, 52, 'pine', 0.8, 0.25], [0, 78, 'pine', 0.65, 0.6],
        [0, 236, 'pine', 0.6, 0.55], [0, 262, 'pine', 0.8, 0.3], [0, 352, 'pine', 0.75, 0.4], [0, 376, 'pine', 0.6, 0.65],
        [1, 40, 'tree', 0.75, 0.35], [1, 108, 'bush', 0.8, 0.1], [1, 158, 'tree', 0.9, 0.2], [1, 204, 'bush', 0.7, 0.5],
        [1, 300, 'tree', 0.95, 0.05], [1, 334, 'tree', 0.7, 0.55], [1, 384, 'bush', 0.8, 0.3],
        [2, 16, 'grass', 1, -0.2], [2, 62, 'bush', 1.1, 0.25], [2, 90, 'flower', 1, 0.6], [2, 122, 'grass', 1.1, -0.05],
        [2, 146, 'flower', 0.9, 0.7], [2, 188, 'tree', 1.25, 0.4], [2, 226, 'grass', 1, 0], [2, 250, 'flower', 1, 0.5],
        [2, 280, 'bush', 1, 0.15], [2, 318, 'flower', 1.1, 0.65], [2, 346, 'grass', 1.2, -0.15], [2, 374, 'tree', 1.1, 0.6]
    ];

    const cloud = '<path d="M14 26a9 9 0 0 1 0-18 12 12 0 0 1 22 3 7.5 7.5 0 0 1 0 15z"/>';
    svg.innerHTML = '<g class="sun"><g class="rays">'
        + Array.from({ length: 12 }, function (_, i) { return '<path d="M0 -29V-36" transform="rotate(' + i * 30 + ')"/>'; }).join('')
        + '</g><circle r="22"/></g>'
        + '<g transform="translate(20 78) scale(1.1)"><g class="cloud c1">' + cloud + '</g></g>'
        + '<g transform="translate(210 66) scale(1.5)"><g class="cloud c2">' + cloud + '</g></g>'
        + '<g transform="translate(318 88) scale(1.2)"><g class="cloud c3">' + cloud + '</g></g>'
        + '<g class="hill h0"><path d="M0 150C40 120 90 118 130 138S220 112 270 124S360 98 400 118V230H0z"/></g>'
        + '<g class="hill h1"><path d="M0 174C60 152 120 162 180 174S300 152 400 168V230H0z"/></g>'
        + '<g class="hill h2"><path d="M0 204C80 186 150 200 220 204S340 190 400 200V230H0z"/></g>'
        + '<g class="butterfly b1"><g><path d="M0 0C-8 -9 -12 0 0 3z"/><path d="M0 0C8 -9 12 0 0 3z"/></g></g>'
        + '<g class="butterfly b2"><g><path d="M0 0C-8 -9 -12 0 0 3z"/><path d="M0 0C8 -9 12 0 0 3z"/></g></g>';

    // height of a hill at x, found by halving along the path
    function heightAt(path, x) {
        let low = 0;
        let high = path.getTotalLength() / 2;
        for (let i = 0; i < 18; i++) {
            const middle = (low + high) / 2;
            if (path.getPointAtLength(middle).x < x && path.getPointAtLength(middle).y < 229) {
                low = middle;
            } else {
                high = middle;
            }
        }
        return path.getPointAtLength(low).y;
    }

    const grown = plants.map(function (plant, i) {
        const hill = svg.querySelector('.h' + plant[0]);
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', 'translate(' + plant[1] + ' ' + (heightAt(hill.firstChild, plant[1]) + 2) + ')');
        g.innerHTML = '<g class="plant"><g class="sway" style="animation-delay:' + -(i * 0.7) + 's">' + shapes[plant[2]] + '</g></g>';
        hill.appendChild(g);
        g.firstChild.style.transitionDelay = (i * 37 % 420) + 'ms';
        return { element: g.firstChild, size: plant[3], start: plant[4] };
    });

    return {
        // NDVI 0.32 is a bare landscape, 0.5 and above a full one
        show: function (ndvi) {
            const green = Math.min(1, Math.max(0, (ndvi - 0.32) / 0.18));
            document.documentElement.style.setProperty('--green', green);
            grown.forEach(function (plant) {
                const scale = Math.min(1, Math.max(0, (green - plant.start) / 0.25)) * plant.size;
                plant.element.style.transform = 'scale(' + scale + ')';
            });
        }
    };
})();

// ---------- rain and leaves ----------

const weather = (function () {
    const canvas = document.getElementById('weather');
    const context = canvas.getContext('2d');
    let drops = [];
    let leaves = [];
    let raining = false;
    let frame = 0;
    let last = 0;

    function resize() {
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = window.innerWidth * ratio;
        canvas.height = window.innerHeight * ratio;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function newDrop(above) {
        return {
            x: Math.random() * (window.innerWidth + 120),
            y: above ? -40 - Math.random() * window.innerHeight * 0.6 : Math.random() * window.innerHeight,
            floor: window.innerHeight * (0.15 + Math.random() * 0.85),
            speed: 900 + Math.random() * 500,
            ring: 0
        };
    }

    function draw(now) {
        const step = Math.min(0.05, (now - last) / 1000);
        last = now;
        context.clearRect(0, 0, window.innerWidth, window.innerHeight);

        context.lineCap = 'round';
        drops = drops.filter(function (drop) {
            if (drop.ring) {
                // small ring where the drop lands
                drop.ring += step * 3.5;
                context.strokeStyle = 'rgba(26, 86, 107, ' + 0.5 * Math.max(0, 1 - drop.ring) + ')';
                context.lineWidth = 1.2;
                context.beginPath();
                context.ellipse(drop.x, drop.floor, 9 * drop.ring, 3.5 * drop.ring, 0, 0, Math.PI * 2);
                context.stroke();
                if (drop.ring >= 1) {
                    if (raining) {
                        Object.assign(drop, newDrop(true));
                    }
                    return raining;
                }
                return true;
            }
            drop.y += drop.speed * step;
            drop.x -= drop.speed * step * 0.12;
            if (drop.y >= drop.floor) {
                drop.ring = 0.05;
            }
            context.strokeStyle = 'rgba(26, 86, 107, 0.45)';
            context.lineWidth = 1.6;
            context.beginPath();
            context.moveTo(drop.x, drop.y);
            context.lineTo(drop.x + 2.6, drop.y - 20);
            context.stroke();
            return true;
        });

        leaves = leaves.filter(function (leaf) {
            leaf.life -= step;
            leaf.vy += 420 * step;
            leaf.vx *= 1 - 1.6 * step;
            leaf.vy *= 1 - 1.6 * step;
            leaf.x += leaf.vx * step;
            leaf.y += leaf.vy * step;
            leaf.angle += leaf.spin * step;
            context.save();
            context.globalAlpha = Math.min(1, Math.max(0, leaf.life * 2));
            context.translate(leaf.x, leaf.y);
            context.rotate(leaf.angle);
            context.fillStyle = leaf.colour;
            context.strokeStyle = 'rgba(20, 61, 43, 0.35)';
            context.lineWidth = 0.8;
            context.beginPath();
            context.moveTo(0, -leaf.size);
            context.quadraticCurveTo(leaf.size, 0, 0, leaf.size);
            context.quadraticCurveTo(-leaf.size, 0, 0, -leaf.size);
            context.fill();
            context.stroke();
            context.restore();
            return leaf.life > 0;
        });

        if (drops.length || leaves.length) {
            frame = requestAnimationFrame(draw);
        } else {
            frame = 0;
            context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        }
    }

    function start() {
        if (!frame) {
            last = performance.now();
            frame = requestAnimationFrame(draw);
        }
    }

    window.addEventListener('resize', resize);
    resize();

    return {
        startRain: function () {
            document.body.classList.add('raining');
            if (reducedMotion.matches) {
                return;
            }
            raining = true;
            const count = Math.min(260, Math.round(window.innerWidth * window.innerHeight / 5000));
            drops = Array.from({ length: count }, function () { return newDrop(true); });
            start();
        },
        stopRain: function () {
            document.body.classList.remove('raining');
            raining = false;
        },
        // leaves fly up from a point of the page
        burst: function (x, y, colour, count) {
            if (reducedMotion.matches) {
                return;
            }
            for (let i = 0; i < count; i++) {
                const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
                const speed = 160 + Math.random() * 260;
                leaves.push({
                    x: x, y: y,
                    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                    angle: Math.random() * 6, spin: (Math.random() - 0.5) * 12,
                    size: 5 + Math.random() * 5, life: 1 + Math.random() * 0.7, colour: colour
                });
            }
            start();
        }
    };
})();

// ---------- plant in the popup ----------

// one leaf for every 0.1 of NDVI
function plantDrawing(value, colour) {
    const count = Math.max(1, Math.round(value * 10));
    const top = 74 - count * 8;
    let leaves = '';
    for (let i = 0; i < count; i++) {
        const last = i === count - 1;
        const side = last ? 0 : (i % 2 ? 1 : -1);
        leaves += '<g transform="translate(30 ' + (74 - (i + 1) * 8) + ') rotate(' + side * 62 + ')">'
            + '<path class="pop-leaf" style="animation-delay:' + (150 + i * 90) + 'ms" fill="' + colour + '" d="M0 0C-8 -6 -6 -15 0 -20C6 -15 8 -6 0 0z"/></g>';
    }
    return '<svg viewBox="0 -8 60 94" aria-hidden="true"><path class="stem" d="M30 76V' + top + '"/>' + leaves
        + '<path class="soil" d="M8 76h44l-5 8H13z"/></svg>';
}
