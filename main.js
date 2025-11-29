const carCanvas = document.getElementById("carCanvas");
carCanvas.width = 300;
const networkCanvas = document.getElementById("networkCanvas");
networkCanvas.width = 300;

const carCtx = carCanvas.getContext("2d");
const networkCtx = networkCanvas.getContext("2d");

const road = new Road(carCanvas.width / 2, carCanvas.width * 0.9);
const N = 500; // Number of cars per generation
let cars = generateCars(N);
let traffic = [];

let currentY = 0;
let generation = 1;
let bestDistance = 0;
let bestDistanceEver = 0;
let previousGenBestDistance = 0;
let autoGenerateEnabled = true; // Auto-generate enabled by default
let lastTrafficGenerationY = 0; // Track where we last generated traffic

const generationVariation = 0.05; // Mutation rate (reduced for more stable learning)
const TRAFFIC_GENERATION_DISTANCE = 2000; // Generate new traffic every 2000 units

let bestCar = cars[0];
if (localStorage.getItem("bestBrain")) {
	console.log('Retrieving the best brain');
	const savedBrain = JSON.parse(localStorage.getItem("bestBrain"));
	ensureBoostNeuron(savedBrain);
	bestCar.brain = savedBrain;
	for (let i = 0; i < cars.length; i++) {
		cars[i].brain = JSON.parse(JSON.stringify(savedBrain));
		ensureBoostNeuron(cars[i].brain);
		if (i != 0) {
			neuralNetwork.mutate(cars[i].brain, generationVariation);
		}
	}
}

populateFixedTraffic();
// Initialize auto-generate state
initializeAutoGenerate();
animate();

function save() {
	localStorage.setItem("bestBrain",
		JSON.stringify(bestCar.brain));
	console.log("Successfully saved!");
	// Show visual feedback
	try {
		const button = window.event?.target || document.querySelector('button[onclick*="save()"]');
		if (button) {
			const originalText = button.innerHTML;
			button.innerHTML = '<span>✓</span> Saved!';
			button.style.background = 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)';
			setTimeout(() => {
				button.innerHTML = originalText;
				button.style.background = '';
			}, 2000);
		}
	} catch (e) {
		// Ignore if button not found
	}
}

function discard() {
	localStorage.removeItem("bestBrain");
	console.log("Successfully discarded!");
}

function generateCars(N) {
	const cars = [];
	for (let i = 0; i < N; i++) {
		const speed = 3;
		const friction = 0.05;
		const maxSpeed = 3;
		cars[i] = new Car(road.getLaneCenter(1), 100, 35, 50, "AI", maxSpeed, speed, friction);
	}
	return cars;
}

function ensureBoostNeuron(network) {
	if (!network || !network.levels || network.levels.length === 0) {
		return;
	}
	const lastLevel = network.levels[network.levels.length - 1];
	if (!lastLevel) return;
	const desiredOutputs = 5;
	while (lastLevel.outputs.length < desiredOutputs) {
		lastLevel.outputs.push(0);
		lastLevel.biases.push(Math.random() * 2 - 1);
		for (let i = 0; i < lastLevel.weights.length; i++) {
			lastLevel.weights[i].push(Math.random() * 2 - 1);
		}
	}
}

function getRandomTrafficSpeed() {
	// Generate random speed between 1.5 and 3.5 for traffic variety
	return 1.5 + Math.random() * 2.0;
}

function populateFixedTraffic() {
	traffic[0] = new Car(road.getLaneCenter(0), -200, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[4] = new Car(road.getLaneCenter(2), -500, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[5] = new Car(road.getLaneCenter(1), -650, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[1] = new Car(road.getLaneCenter(2), -700, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[2] = new Car(road.getLaneCenter(1), -850, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[3] = new Car(road.getLaneCenter(1), -1000, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[6] = new Car(road.getLaneCenter(0), -1150, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[9] = new Car(road.getLaneCenter(1), -1300, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[8] = new Car(road.getLaneCenter(1), -1450, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[7] = new Car(road.getLaneCenter(2), -1600, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[10] = new Car(road.getLaneCenter(0), -1800, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[11] = new Car(road.getLaneCenter(1), -1900, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[12] = new Car(road.getLaneCenter(0), -2000, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[13] = new Car(road.getLaneCenter(2), -2150, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[14] = new Car(road.getLaneCenter(1), -2300, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[15] = new Car(road.getLaneCenter(2), -2500, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[16] = new Car(road.getLaneCenter(0), -2500, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[17] = new Car(road.getLaneCenter(1), -2700, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[18] = new Car(road.getLaneCenter(0), -2950, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[19] = new Car(road.getLaneCenter(1), -2800, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[20] = new Car(road.getLaneCenter(0), -3000, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[21] = new Car(road.getLaneCenter(2), -3000, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[22] = new Car(road.getLaneCenter(1), -3200, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[23] = new Car(road.getLaneCenter(0), -3400, 35, 50, "DUMMY", getRandomTrafficSpeed());
	traffic[24] = new Car(road.getLaneCenter(1), -3400, 35, 50, "DUMMY", getRandomTrafficSpeed());

	return traffic;
}

function populateTraffic() {

	let width = 35;
	let height = 50;
	let minDistance = -50;
	let minPosition = currentY - 50;
	let maxPosition = currentY + minDistance * 19;
	let lastY;


	for (let i = 0; i < 50; i++) {
		let randomLane = Math.floor(Math.random() * 3);

		let position = minPosition + Math.floor(Math.random() * (maxPosition - minPosition));

		// Each car gets a random speed
		const randomSpeed = getRandomTrafficSpeed();

		traffic[i] = new Car(
			road.getLaneCenter(randomLane),
			position,
			width,
			height,
			"DUMMY",
			randomSpeed
		);

		currentY = position;
		minPosition = currentY + minDistance;
		maxPosition = currentY + minDistance * (19 - i);
	}

	console.log("Dummy cars generated.");
	return traffic;
}

function generateTrafficAhead(aheadOfY) {
	// Generate traffic cars ahead of the given Y position
	const width = 35;
	const height = 50;
	const startY = aheadOfY - 500; // Start generating 500 units ahead (more negative)
	const endY = aheadOfY - 2000; // End 2000 units ahead (more negative)
	
	// Generate 15-25 cars in the range
	const carCount = 15 + Math.floor(Math.random() * 11);
	let generatedCount = 0;
	
	for (let i = 0; i < carCount; i++) {
		const randomLane = Math.floor(Math.random() * 3);
		// Distribute cars evenly in the range with some randomness
		const t = i / (carCount - 1);
		const basePosition = startY + (endY - startY) * t;
		const position = basePosition + (Math.random() * 100 - 50);
		
		// Check if position is not too close to existing traffic
		let tooClose = false;
		for (let j = 0; j < traffic.length; j++) {
			if (traffic[j] && Math.abs(traffic[j].y - position) < 80) {
				tooClose = true;
				break;
			}
		}
		
		if (!tooClose) {
			// Each car gets a random speed
			const randomSpeed = getRandomTrafficSpeed();
			traffic.push(new Car(
				road.getLaneCenter(randomLane),
				position,
				width,
				height,
				"DUMMY",
				randomSpeed
			));
			generatedCount++;
		}
	}
	
	console.log(`Auto-generated ${generatedCount} traffic cars ahead of Y=${aheadOfY.toFixed(0)}. Total traffic: ${traffic.length}`);
}

function updateTrafficBehavior(car) {
	if (!car || !car.controls || car.controlType !== "DUMMY") return;

	// Ensure forward motion
	car.controls.forward = true;

	// Initialize state fields if missing
	if (car.laneChangeCooldown == null) {
		car.laneChangeCooldown = 0;
		car.laneChanging = false;
		car.laneChangeDirection = 0;
		car.laneChangeFrames = 0;
	}

	// Cooldown before considering another lane change
	if (car.laneChangeCooldown > 0) {
		car.laneChangeCooldown--;
	}

	// Possibly start a new lane change
	if (!car.laneChanging && car.laneChangeCooldown <= 0) {
		// Small probability per frame to initiate a lane change
		if (Math.random() < 0.002) {
			car.laneChanging = true;
			car.laneChangeFrames = 0;
			car.laneChangeDirection = Math.random() < 0.5 ? -1 : 1; // -1 = left, 1 = right
			car.signalLeft = car.laneChangeDirection < 0;
			car.signalRight = car.laneChangeDirection > 0;
		}
	}

	if (car.laneChanging) {
		car.laneChangeFrames++;
		// Apply steering during lane change
		car.controls.left = car.laneChangeDirection < 0;
		car.controls.right = car.laneChangeDirection > 0;

		// Stop lane change after a certain duration
		if (car.laneChangeFrames > 180) { // ~3 seconds at 60fps
			car.laneChanging = false;
			car.laneChangeFrames = 0;
			car.laneChangeDirection = 0;
			car.controls.left = false;
			car.controls.right = false;
			car.signalLeft = false;
			car.signalRight = false;
			// Set a cooldown before next lane change
			car.laneChangeCooldown = 300 + Math.floor(Math.random() * 300);
		}
	}
}

function initializeAutoGenerate() {
	const button = document.getElementById('autoGenerateBtn');
	if (button) {
		button.innerHTML = '<span>⚡</span> Auto Generate: ON';
		button.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
	}
	
	// Initialize tracking with current best car position
	if (bestCar) {
		lastTrafficGenerationY = bestCar.y;
		// Generate initial traffic ahead immediately
		generateTrafficAhead(bestCar.y);
	} else {
		lastTrafficGenerationY = 100; // Start position
		// Generate initial traffic ahead of starting position
		generateTrafficAhead(100);
	}
	console.log(`Auto-generate enabled by default. Starting from Y=${lastTrafficGenerationY}. Initial traffic generated.`);
}

function toggleAutoGenerate() {
	autoGenerateEnabled = !autoGenerateEnabled;
	const button = document.getElementById('autoGenerateBtn');
	
	if (autoGenerateEnabled) {
		button.innerHTML = '<span>⚡</span> Auto Generate: ON';
		button.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
		// Initialize tracking with current best car position
		if (bestCar) {
			lastTrafficGenerationY = bestCar.y;
			// Generate initial traffic ahead immediately
			generateTrafficAhead(bestCar.y);
		} else {
			lastTrafficGenerationY = 100; // Start position
			// Generate initial traffic ahead of starting position
			generateTrafficAhead(100);
		}
		console.log(`Auto-generate enabled. Starting from Y=${lastTrafficGenerationY}. Initial traffic generated.`);
	} else {
		button.innerHTML = '<span>⚡</span> Auto Generate: OFF';
		button.style.background = '';
		console.log("Auto-generate disabled");
	}
}

function animate(time) {
	// Update traffic (including random lane changes with turn signals)
	for (let i = 0; i < traffic.length; i++) {
		updateTrafficBehavior(traffic[i]);
		traffic[i].update(road.borders, []);
	}
	
	// Update all cars
	for (let i = 0; i < cars.length; i++) {
		cars[i].update(road.borders, traffic);
	}

	// Find best car (furthest forward among alive cars)
	const aliveCars = cars.filter(c => !c.damaged);
	if (aliveCars.length > 0) {
		bestCar = aliveCars.find(
			c => c.y == Math.min(...aliveCars.map(c => c.y))
		);
	} else {
		// If all cars are damaged, find the one that traveled furthest
		bestCar = cars.reduce((best, car) => {
			const bestDist = 100 - best.y;
			const carDist = 100 - car.y;
			return carDist > bestDist ? car : best;
		});
	}

	// Auto-generate traffic if enabled
	if (autoGenerateEnabled && bestCar) {
		const bestCarY = bestCar.y;
		// Generate new traffic ahead of the best car
		const distanceMoved = lastTrafficGenerationY - bestCarY; // Positive when moving forward
		
		if (distanceMoved >= TRAFFIC_GENERATION_DISTANCE) {
			generateTrafficAhead(bestCarY);
			lastTrafficGenerationY = bestCarY;
		}
		
		// Clean up traffic that's far behind (keep cars within reasonable range)
		if (bestCarY < -500) {
			const beforeCleanup = traffic.length;
			traffic = traffic.filter(car => {
				if (!car) return false;
				// Keep cars that are ahead (lower Y) or not too far behind (within 3000 units)
				return car.y <= bestCarY + 3000;
			});
			
			if (traffic.length < beforeCleanup) {
				console.log(`Cleaned up ${beforeCleanup - traffic.length} traffic cars. Remaining: ${traffic.length}`);
			}
		}
	}

	// Check if all cars are damaged - time for next generation
	if (aliveCars.length === 0) {
		evolveGeneration();
	}

	// Update best distance
	const currentBestDistance = 100 - bestCar.y;
	if (currentBestDistance > bestDistance) {
		bestDistance = currentBestDistance;
	}
	if (bestDistance > bestDistanceEver) {
		bestDistanceEver = bestDistance;
	}

	// Update canvas sizes
	carCanvas.height = window.innerHeight;
	networkCanvas.height = window.innerHeight;

	// Draw road and traffic
	carCtx.save();
	carCtx.translate(0, -bestCar.y + carCanvas.height * 0.7);
	road.draw(carCtx);
	
	for (let i = 0; i < traffic.length; i++) {
		traffic[i].draw(carCtx);
	}

	// Draw all cars with transparency
	carCtx.globalAlpha = 0.2;
	for (let i = 0; i < cars.length; i++) {
		if (cars[i] !== bestCar) {
			cars[i].draw(carCtx, cars[i].damaged ? "#DC2626" : null);
		}
	}
	carCtx.globalAlpha = 1;
	
	// Draw best car highlighted
	bestCar.draw(carCtx, bestCar.damaged ? "#DC2626" : "#FCD34D", true);
	currentY = bestCar.y;

	carCtx.restore();

	// Draw network visualization
	Visualizer.drawNetwork(networkCtx, bestCar.brain, time);

	// Update stats display
	updateStats();

	requestAnimationFrame(animate);
}

function train() {
	// Manually trigger evolution based on current best brain
	// First, ensure we have the actual best car selected
	const aliveCars = cars.filter(c => !c.damaged);
	if (aliveCars.length > 0) {
		bestCar = aliveCars.find(
			c => c.y == Math.min(...aliveCars.map(c => c.y))
		);
	} else {
		// If all damaged, find the one that traveled furthest
		bestCar = cars.reduce((best, car) => {
			const bestDist = 100 - best.y;
			const carDist = 100 - car.y;
			return carDist > bestDist ? car : best;
		});
	}
	
	evolveGeneration();
	
	// Show visual feedback
	const button = document.querySelector('button[onclick="train()"]');
	if (button) {
		const originalText = button.innerHTML;
		button.innerHTML = '<span>⚡</span> Training...';
		button.style.background = 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
		setTimeout(() => {
			button.innerHTML = originalText;
			button.style.background = '';
		}, 1000);
	}
}

function evolveGeneration() {
	// Calculate fitness for each car (distance traveled + bonus for survival)
	cars.forEach(car => {
		const distance = 100 - car.y;
		const survivalBonus = car.damaged ? 0 : distance * 0.1; // Bonus for staying alive
		car.fitness = distance + survivalBonus;
	});

	// Sort by fitness (best first)
	cars.sort((a, b) => b.fitness - a.fitness);

	// Get the absolute best car
	const currentBest = cars[0];
	const currentBestDistance = 100 - currentBest.y;
	
	// Save this generation's best distance (from tracking in animate loop)
	const thisGenBest = bestDistance > 0 ? bestDistance : currentBestDistance;
	
	// Update all-time best
	if (thisGenBest > bestDistanceEver) {
		bestDistanceEver = thisGenBest;
	}
	
	// Save previous generation's best for comparison (before we update it)
	const prevGenBestForComparison = previousGenBestDistance;
	previousGenBestDistance = thisGenBest;
	
	bestCar = currentBest;
	localStorage.setItem("bestBrain", JSON.stringify(bestCar.brain)); // Auto-save best brain

	// Create new generation
	const newCars = [];
	
	// Always keep the absolute best brain (no mutation) - this ensures we never regress
	newCars[0] = new Car(road.getLaneCenter(1), 100, 35, 50, "AI", 3, 3, 0.05);
	newCars[0].brain = JSON.parse(JSON.stringify(bestCar.brain));
	ensureBoostNeuron(newCars[0].brain);
	
	// Keep top 5% as elite (no mutation) - excluding the first one we already added
	const eliteCount = Math.max(1, Math.floor(N * 0.05));
	for (let i = 1; i < eliteCount; i++) {
		newCars[i] = new Car(road.getLaneCenter(1), 100, 35, 50, "AI", 3, 3, 0.05);
		newCars[i].brain = JSON.parse(JSON.stringify(cars[i].brain));
		ensureBoostNeuron(newCars[i].brain);
	}

	// Create rest from top performers with mutation
	for (let i = eliteCount; i < N; i++) {
		const topPercent = Math.max(1, Math.floor(N * 0.3));
		let parentIndex;
		
		// 70% chance to pick from top 10%, 30% chance from top 30%
		if (Math.random() < 0.7 && topPercent >= 10) {
			parentIndex = Math.floor(Math.random() * Math.floor(N * 0.1));
		} else {
			parentIndex = Math.floor(Math.random() * topPercent);
		}
		
		newCars[i] = new Car(road.getLaneCenter(1), 100, 35, 50, "AI", 3, 3, 0.05);
		newCars[i].brain = JSON.parse(JSON.stringify(cars[parentIndex].brain));
		ensureBoostNeuron(newCars[i].brain);
		neuralNetwork.mutate(newCars[i].brain, generationVariation);
	}

	cars = newCars;
	generation++;
	
	// Reset bestDistance for tracking the new generation
	bestDistance = 0;
	
	// Reset traffic positions
	populateFixedTraffic();
	
	// Reset auto-generate tracking
	lastTrafficGenerationY = -4000;
	
	// Calculate improvement (comparing this generation's best to previous generation's best)
	const improvement = prevGenBestForComparison > 0 && generation > 1
		? ((thisGenBest - prevGenBestForComparison) / prevGenBestForComparison * 100).toFixed(1)
		: "N/A";
	
	console.log(`Generation ${generation} started!`);
	if (generation > 1) {
		console.log(`  Previous gen best: ${prevGenBestForComparison.toFixed(0)}`);
		console.log(`  This gen best: ${thisGenBest.toFixed(0)}`);
	}
	console.log(`  All-time best: ${bestDistanceEver.toFixed(0)}`);
	if (improvement !== "N/A") {
		console.log(`  Improvement: ${improvement >= 0 ? '+' : ''}${improvement}%`);
	}
}

function updateStats() {
	const aliveCount = cars.filter(c => !c.damaged).length;
	const statsDiv = document.getElementById('stats');
	if (statsDiv) {
		// Calculate improvement based on previous generation's best
		let improvement = "0.0";
		let improvementColor = "#6B7280"; // Gray for no data
		
		if (previousGenBestDistance > 0 && bestDistance > 0) {
			const improvementValue = ((bestDistance - previousGenBestDistance) / previousGenBestDistance * 100);
			improvement = improvementValue.toFixed(1);
			improvementColor = improvementValue >= 0 ? "#10B981" : "#EF4444";
		} else if (previousGenBestDistance > 0) {
			// Generation just started, show previous gen's improvement
			improvement = "—";
		}
		
		const currentSpeed = bestCar ? Math.abs(bestCar.speed) : 0;

		statsDiv.innerHTML = `
			<div class="stat-item">
				<span class="stat-label">Generation:</span>
				<span class="stat-value">${generation}</span>
			</div>
			<div class="stat-item">
				<span class="stat-label">Alive:</span>
				<span class="stat-value">${aliveCount}/${N}</span>
			</div>
			<div class="stat-item">
				<span class="stat-label">Best Distance:</span>
				<span class="stat-value">${bestDistance.toFixed(0)}</span>
			</div>
			<div class="stat-item">
				<span class="stat-label">Best Ever:</span>
				<span class="stat-value">${bestDistanceEver.toFixed(0)}</span>
			</div>
			<div class="stat-item">
				<span class="stat-label">Prev Gen Best:</span>
				<span class="stat-value">${previousGenBestDistance.toFixed(0)}</span>
			</div>
			<div class="stat-item">
				<span class="stat-label">Speed:</span>
				<span class="stat-value">${currentSpeed.toFixed(2)}</span>
			</div>
		`;
	}
}