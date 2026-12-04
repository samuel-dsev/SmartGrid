// Vista axonométrica da ligação fonte–ramal–residência.
export function drawHouse(canvas) {
  const ctx = canvas.getContext("2d");
  function paint() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.scale(ratio, ratio);
    const scale = Math.min(width / 450, height / 205);
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    const point = ([x, y, z = 0]) => [
      (x - y) * 0.88 + 20,
      (x + y) * 0.36 - z + 18,
    ];
    function path(points, color, fill = "", weight = 1) {
      ctx.beginPath();
      points
        .map(point)
        .forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
    for (let i = -320; i <= 320; i += 20) {
      path(
        [
          [i, -320],
          [i, 320],
        ],
        "#b7f0ca13",
      );
      path(
        [
          [-320, i],
          [320, i],
        ],
        "#b7f0ca13",
      );
    }
    const edge = "#95d6b6";
    path(
      [
        [-55, -40],
        [68, -40],
        [68, 65],
        [-55, 65],
      ],
      edge,
      "#144e43",
    );
    path(
      [
        [-55, 65],
        [68, 65],
        [68, 65, -5],
        [-55, 65, -5],
      ],
      "#6ca28a",
      "#17493e",
    );
    path(
      [
        [68, -40],
        [68, 65],
        [68, 65, -5],
        [68, -40, -5],
      ],
      "#6ca28a",
      "#1b5545",
    );
    // Fachada, parede lateral e telhado usam a mesma projeção.
    path(
      [
        [55, -28],
        [55, 52],
        [55, 52, 47],
        [55, 12, 80],
        [55, -28, 47],
      ],
      edge,
      "#26715a",
      1.5,
    );
    path(
      [
        [-42, 52],
        [55, 52],
        [55, 52, 47],
        [-42, 52, 47],
      ],
      edge,
      "#205b4e",
      1.5,
    );
    path(
      [
        [-49, 57, 44],
        [61, 57, 44],
        [61, 12, 82],
        [-49, 12, 82],
      ],
      edge,
      "#387a64",
      1.6,
    );
    path(
      [
        [-49, 12, 82],
        [61, 12, 82],
        [61, -33, 44],
        [-49, -33, 44],
      ],
      edge,
      "#275c50",
      1.3,
    );
    for (let x = -42; x < 60; x += 9)
      path(
        [
          [x, 56, 45],
          [x, 12, 81],
        ],
        "#a9d8b654",
      );
    path(
      [
        [55, 3, 1],
        [55, 21, 1],
        [55, 21, 32],
        [55, 3, 32],
      ],
      edge,
      "#194b42",
    );
    for (const x of [-31, -9, 24]) {
      path(
        [
          [x, 52, 18],
          [x + 15, 52, 18],
          [x + 15, 52, 33],
          [x, 52, 33],
        ],
        "#b6e8bc",
        "#8bbb88",
      );
      path(
        [
          [x + 7.5, 52, 18],
          [x + 7.5, 52, 33],
        ],
        "#46735b",
      );
    }
    path(
      [
        [55, -20, 20],
        [55, -7, 20],
        [55, -7, 35],
        [55, -20, 35],
      ],
      edge,
      "#9fc788",
    );
    // Poste, condutores e sinalização do ramal simulado.
    path(
      [
        [-97, 66],
        [-97, 66, 80],
      ],
      "#b5dbba",
      "",
      3,
    );
    path(
      [
        [-108, 66, 77],
        [-86, 66, 77],
      ],
      edge,
      "",
      3,
    );
    path(
      [
        [-104, 66, 78],
        [-76, 66, 54],
        [-37, 52, 37],
      ],
      "#c6ed92",
      "",
      1.4,
    );
    path(
      [
        [-90, 66, 80],
        [-68, 66, 57],
        [-31, 52, 38],
      ],
      "#83ae9b",
      "",
      1.2,
    );
    path(
      [
        [53, 22],
        [83, 22],
        [83, 59],
        [113, 59],
      ],
      "#d0ee89",
      "",
      1.6,
    );
    const [px, py] = point([113, 59]);
    ctx.fillStyle = "#cbf485";
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.font = "10px 'Segoe UI',sans-serif";
    ctx.fillStyle = "#c2e7cc";
    ctx.fillText("220 V", px + 8, py + 3);
  }
  new ResizeObserver(paint).observe(canvas);
}
