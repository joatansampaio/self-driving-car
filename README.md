## Overview

To play with it visit:
- https://joatansampaio.github.io/self-driving-car/

This project simulates a self-driving car using pure JavaScript and HTML5 canvas:

- **No external libraries** – everything is done with vanilla JS and DOM APIs.
- **Neural network "brain"** – a small feed-forward neural network controls the car based on sensor input.
- **Genetic-style training** – multiple AI cars evolve over generations, using mutation and selection.
- **Dual canvas UI**:
  - Road and cars on the left.
  - Neural network visualization on the right.

---

## Features (Beyond the Original Tutorial)

- **Genetic evolution** with:
  - Elite preservation and weighted parent selection.
  - Automatic next-generation when all cars crash.
  - Manual "Train" button to force evolution.
- **Boost / acceleration neuron**:
  - Fifth output neuron controls a 50% speed boost.
  - Visualized as a ⚡ node in the network panel.
- **Improved visualizations**:
  - Modern gradient UI theme.
  - Animated, color-coded network:
    - Edge thickness and color based on weight sign/magnitude.
    - Node glow based on activation.
    - Labeled outputs: Forward, Left, Right, Reverse, Accel.
  - Enhanced sensor rays:
    - Color-coded distance (green/yellow/red).
    - Highlighted intersection points.
- **Dynamic traffic**:
  - Traffic cars move at random speeds.
  - Optional auto-generation of new traffic as the best car advances.
  - Some traffic cars randomly **change lanes like crazy**:
    - Show turn signals (blinkers).
    - Signals are "seen" by the sensors so the NN can learn to react.

---

## Controls

- **UI Buttons**:
  - **Train** – evolve a new generation from the current best brain.
  - **Save Brain** – store current best brain in `localStorage`.
  - **Discard** – clear saved brain.
  - **Auto Generate** – toggle continuous creation of new traffic ahead.
  - **Generate Cars** – manually populate traffic.
  - **Restart** – reload the page.

---

## Project Structure

- `index.html` – main page and canvas containers.
- `style.css` – layout and modern UI styling.
- `main.js` – simulation loop, training logic, traffic generation, stats.
- `car.js` – `Car` class, movement, drawing, collision, brain integration.
- `controls.js` – keyboard and dummy control modes.
- `sensor.js` – ray-based sensor system and intersection computation.
- `network.js` – neural network and mutation logic.
- `visualizer.js` – interactive network visualization on the right canvas.
- `road.js` – lane layout and road drawing.
- `utils.js` – math and geometry helpers.
---

## License / Attribution

- Base ideas and initial architecture from the YouTube course by Radu Mariescu-Istodor.
- This project extends that base with additional features, UI, and training logic.
- [Self-driving car — JavaScript course](https://www.youtube.com/watch?v=Rs_rAxEsAvI)