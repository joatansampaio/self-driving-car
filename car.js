class Car {

	constructor(x, y, width, height, controlType, maxSpeed = 3, acceleration = .3, friction = .02, color = null) {
		this.x = x;
		this.y = y;
		this.width = width;
		this.height = height;

		this.speed = 0;
		this.acceleration = acceleration;
		this.maxSpeed = maxSpeed;
		this.baseMaxSpeed = maxSpeed; // Store original max speed for boost calculations
		this.friction = friction;
		this.angle = 0;
		this.damaged = false;
		this.useBrain = controlType == "AI";
		this.controlType = controlType;

		if (controlType != "DUMMY") {
			this.sensor = new Sensor(this);
			this.brain = new neuralNetwork(
				[this.sensor.rayCount, 6, 5] // 5 outputs: forward, left, right, reverse, boost
			);
		}
		this.controls = new Controls(controlType);

		// Signaling state (used for traffic cars that change lanes)
		this.signalLeft = false;
		this.signalRight = false;

		// Assign color based on control type or use provided color
		if (color) {
			this.color = color;
		} else if (controlType == "DUMMY") {
			// Traffic cars get one of 3 colors
			const trafficColors = ["#3B82F6", "#EF4444", "#10B981"]; // Blue, Red, Green
			this.color = trafficColors[Math.floor(Math.random() * trafficColors.length)];
		} else {
			// AI cars default to black
			this.color = "#1F2937";
		}
	}

	update(roadBorders, traffic) {
		if (!this.damaged) {
			this.#move();
			this.polygon = this.#createPolygon();
			this.damaged = this.#assessDamage(roadBorders, traffic);
		}
		if (this.sensor) {
			this.sensor.update(roadBorders, traffic);
			const offsets = this.sensor.readings.map(s => {
				if (s == null) return 0;
				let v = 1 - s.offset;
				// If the ray hits a signaling car, slightly boost the signal so the network can learn to respond
				if (s.signalLeft || s.signalRight) {
					v = Math.min(1, v + 0.25);
				}
				return v;
			});
			const outputs = neuralNetwork.feedForward(offsets, this.brain);
			// console.log(outputs);

			if (this.useBrain) {
				this.controls.forward = outputs[0];
				this.controls.left = outputs[1];
				this.controls.right = outputs[2];
				this.controls.reverse = outputs[3];
				this.controls.boost = outputs[4]; // Boost/acceleration output
			}
		}

	}

	#assessDamage(roadBorders, traffic) {
		for (let i = 0; i < roadBorders.length; i++) {
			if (polysIntersect(this.polygon, roadBorders[i])) {
				return true;
			}
		}
		for (let i = 0; i < traffic.length; i++) {
			if (polysIntersect(this.polygon, traffic[i].polygon)) {
				return true;
			}
		}
		return false;
	}

	#createPolygon() {
		const points = [];
		const rad = Math.hypot(this.width, this.height) / 2;
		const alpha = Math.atan2(this.width, this.height);
		points.push({
			x: this.x - Math.sin(this.angle - alpha) * rad,
			y: this.y - Math.cos(this.angle - alpha) * rad
		});
		points.push({
			x: this.x - Math.sin(this.angle + alpha) * rad,
			y: this.y - Math.cos(this.angle + alpha) * rad
		});
		points.push({
			x: this.x - Math.sin(Math.PI + this.angle - alpha) * rad,
			y: this.y - Math.cos(Math.PI + this.angle - alpha) * rad
		});
		points.push({
			x: this.x - Math.sin(Math.PI + this.angle + alpha) * rad,
			y: this.y - Math.cos(Math.PI + this.angle + alpha) * rad
		});
		return points;
	}

	#move() {
		// Apply boost: increase max speed by up to 50% when boost is active
		if (this.controls.boost) {
			this.maxSpeed = this.baseMaxSpeed * 1.5; // 50% speed boost
		} else {
			this.maxSpeed = this.baseMaxSpeed;
		}

		if (this.controls.forward)
			this.speed += this.acceleration;
		if (this.controls.reverse)
			this.speed -= this.acceleration;

		if (this.speed > this.maxSpeed)
			this.speed = this.maxSpeed;
		if (this.speed < -this.maxSpeed / 2)
			this.speed = -this.maxSpeed / 2;

		if (this.speed > 0)
			this.speed -= this.friction;
		if (this.speed < 0)
			this.speed += this.friction;

		if (Math.abs(this.speed) < this.friction)
			this.speed = 0;

		if (this.speed != 0) {
			const flip = this.speed > 0 ? 1 : -1;

			if (this.controls.left)
				this.angle += 0.03 * flip;
			if (this.controls.right)
				this.angle -= 0.03 * flip;
		}

		this.x -= Math.sin(this.angle) * this.speed;
		this.y -= Math.cos(this.angle) * this.speed;
	}

	#drawRoundedRect(ctx, x, y, width, height, radius) {
		ctx.beginPath();
		ctx.moveTo(x + radius, y);
		ctx.lineTo(x + width - radius, y);
		ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
		ctx.lineTo(x + width, y + height - radius);
		ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
		ctx.lineTo(x + radius, y + height);
		ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
		ctx.lineTo(x, y + radius);
		ctx.quadraticCurveTo(x, y, x + radius, y);
		ctx.closePath();
	}

	draw(ctx, overrideColor = null, drawSensor = false) {
		const drawColor = overrideColor || this.color;
		
		ctx.save();
		ctx.translate(this.x, this.y);
		ctx.rotate(-this.angle);

		// Draw car body with rounded corners
		ctx.fillStyle = drawColor;
		this.#drawRoundedRect(ctx, -this.width / 2, -this.height / 2, this.width, this.height, 3);
		ctx.fill();

		// Draw windshield and rear window
		ctx.fillStyle = this.damaged ? "#7F1D1D" : "rgba(255, 255, 255, 0.3)";
		this.#drawRoundedRect(ctx, -this.width / 2 + 4, -this.height / 2 + 6, this.width - 8, this.height / 3, 2);
		ctx.fill();
		this.#drawRoundedRect(ctx, -this.width / 2 + 4, this.height / 2 - this.height / 3 - 6, this.width - 8, this.height / 3, 2);
		ctx.fill();

		// Draw wheels
		ctx.fillStyle = "#1F2937";
		const wheelWidth = 5;
		const wheelHeight = 10;
		// Front left wheel
		ctx.fillRect(-this.width / 2 - 3, -this.height / 2 + 10, wheelWidth, wheelHeight);
		// Front right wheel
		ctx.fillRect(this.width / 2 - 2, -this.height / 2 + 10, wheelWidth, wheelHeight);
		// Back left wheel
		ctx.fillRect(-this.width / 2 - 3, this.height / 2 - 20, wheelWidth, wheelHeight);
		// Back right wheel
		ctx.fillRect(this.width / 2 - 2, this.height / 2 - 20, wheelWidth, wheelHeight);

		// Draw wheel rims
		ctx.fillStyle = "#4B5563";
		const rimSize = 3;
		ctx.fillRect(-this.width / 2 - 2, -this.height / 2 + 12, rimSize, rimSize);
		ctx.fillRect(this.width / 2 - 1, -this.height / 2 + 12, rimSize, rimSize);
		ctx.fillRect(-this.width / 2 - 2, this.height / 2 - 18, rimSize, rimSize);
		ctx.fillRect(this.width / 2 - 1, this.height / 2 - 18, rimSize, rimSize);

		// Draw border/outline
		ctx.strokeStyle = this.damaged ? "#DC2626" : "rgba(0, 0, 0, 0.3)";
		ctx.lineWidth = 2;
		this.#drawRoundedRect(ctx, -this.width / 2, -this.height / 2, this.width, this.height, 3);
		ctx.stroke();

		// Draw turn signals for traffic cars
		if (this.controls.controlType === "DUMMY") {
			const signalRadius = 3;
			// Front-left signal
			if (this.signalLeft) {
				ctx.beginPath();
				ctx.fillStyle = "#fbbf24"; // amber
				ctx.arc(-this.width / 2 + signalRadius, -this.height / 2 + signalRadius, signalRadius, 0, Math.PI * 2);
				ctx.fill();
			}
			// Front-right signal
			if (this.signalRight) {
				ctx.beginPath();
				ctx.fillStyle = "#fbbf24"; // amber
				ctx.arc(this.width / 2 - signalRadius, -this.height / 2 + signalRadius, signalRadius, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		ctx.restore();

		if (this.sensor && drawSensor)
			this.sensor.draw(ctx);
	}

}