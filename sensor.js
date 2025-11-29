class Sensor {
	constructor(car) {
		this.car = car;
		this.rayCount = 5;
		this.rayLength = 150;
		this.arraySpread = Math.PI / 2;

		this.rays = [];
		this.readings = [];
	}

	update(roadBorders, traffic) {
		this.#castRays();
		this.readings = [];
		for (let i = 0; i < this.rays.length; i++) {
			this.readings.push(
				this.#getReading(
					this.rays[i],
					roadBorders,
					traffic
				)
			);
		}
	}

	#getReading(ray, roadBorders, traffic) {
		let touches = [];

		for (let i = 0; i < roadBorders.length; i++) {
			const touch = getIntersection(
				ray[0],
				ray[1],
				roadBorders[i][0],
				roadBorders[i][1]
			);
			if (touch) {
				touches.push(touch);
			}

		}

		for(let i = 0; i < traffic.length; i++){
			const poly = traffic[i].polygon;
			for(let j = 0; j < poly.length; j++){
				const value = getIntersection(
					ray[0],
					ray[1],
					poly[j],
					poly[(j+1) % poly.length]
				)
				if(value){
					// Attach signaling info so the neural network can anticipate lane changes
					value.signalLeft = traffic[i].signalLeft || false;
					value.signalRight = traffic[i].signalRight || false;
					touches.push(value);
				}
			}
		}

		if (touches.length == 0) {
			return null;
		} else {
			const offsets = touches.map(e => e.offset);
			const minOffset = Math.min(...offsets);
			return touches.find(e => e.offset == minOffset);
		}
	}

	#castRays() {
		this.rays = [];
		for (let i = 0; i < this.rayCount; i++) {
			const rayAngle = lerp(
				this.arraySpread / 2,
				-this.arraySpread / 2,
				this.rayCount == 1 ? .5 : i / (this.rayCount - 1)
			) + this.car.angle;

			const start = { x: this.car.x, y: this.car.y };
			const end = {
				x: this.car.x -
					Math.sin(rayAngle) * this.rayLength,
				y: this.car.y -
					Math.cos(rayAngle) * this.rayLength
			};
			this.rays.push([start, end]);
		}
	}

	draw(ctx) {
		for (let i = 0; i < this.rayCount; i++) {
			const start = this.rays[i][0];
			const rayEnd = this.rays[i][1];
			const reading = this.readings[i];
			
			let intersectionPoint = rayEnd;
			let hasIntersection = false;
			let distance = this.rayLength;
			
			if (reading) {
				intersectionPoint = reading;
				hasIntersection = true;
				// Calculate distance from car to intersection
				distance = Math.hypot(
					intersectionPoint.x - start.x,
					intersectionPoint.y - start.y
				);
			}
			
			// Calculate normalized distance (0 = close, 1 = far)
			const normalizedDistance = distance / this.rayLength;
			
			// Draw inactive part of ray (beyond intersection or full ray if no intersection)
			if (hasIntersection) {
				// Draw the part beyond the intersection with low opacity
				ctx.beginPath();
				ctx.lineWidth = 1.5;
				ctx.strokeStyle = `rgba(100, 100, 100, 0.2)`;
				ctx.setLineDash([5, 5]);
				ctx.moveTo(intersectionPoint.x, intersectionPoint.y);
				ctx.lineTo(rayEnd.x, rayEnd.y);
				ctx.stroke();
				ctx.setLineDash([]);
			}
			
			// Draw active ray with gradient based on distance
			const gradient = ctx.createLinearGradient(
				start.x, start.y,
				intersectionPoint.x, intersectionPoint.y
			);
			
			// Color changes from green (safe/far) to yellow (caution) to red (danger/close)
			if (normalizedDistance > 0.6) {
				// Safe zone - green
				gradient.addColorStop(0, "rgba(34, 197, 94, 0.8)");
				gradient.addColorStop(1, "rgba(34, 197, 94, 0.4)");
			} else if (normalizedDistance > 0.3) {
				// Caution zone - yellow/orange
				gradient.addColorStop(0, "rgba(251, 191, 36, 0.9)");
				gradient.addColorStop(1, "rgba(251, 191, 36, 0.5)");
			} else {
				// Danger zone - red
				gradient.addColorStop(0, "rgba(239, 68, 68, 1.0)");
				gradient.addColorStop(1, "rgba(239, 68, 68, 0.6)");
			}
			
			ctx.beginPath();
			ctx.lineWidth = hasIntersection ? 3 : 2;
			ctx.strokeStyle = gradient;
			ctx.moveTo(start.x, start.y);
			ctx.lineTo(intersectionPoint.x, intersectionPoint.y);
			ctx.stroke();
			
			// Draw intersection point indicator
			if (hasIntersection) {
				// Outer glow
				const glowGradient = ctx.createRadialGradient(
					intersectionPoint.x, intersectionPoint.y, 0,
					intersectionPoint.x, intersectionPoint.y, 8
				);
				
				if (normalizedDistance < 0.3) {
					// Close - red danger indicator
					glowGradient.addColorStop(0, "rgba(239, 68, 68, 0.8)");
					glowGradient.addColorStop(0.5, "rgba(239, 68, 68, 0.4)");
					glowGradient.addColorStop(1, "rgba(239, 68, 68, 0)");
				} else if (normalizedDistance < 0.6) {
					// Medium - yellow warning
					glowGradient.addColorStop(0, "rgba(251, 191, 36, 0.7)");
					glowGradient.addColorStop(0.5, "rgba(251, 191, 36, 0.3)");
					glowGradient.addColorStop(1, "rgba(251, 191, 36, 0)");
				} else {
					// Far - green safe
					glowGradient.addColorStop(0, "rgba(34, 197, 94, 0.6)");
					glowGradient.addColorStop(0.5, "rgba(34, 197, 94, 0.3)");
					glowGradient.addColorStop(1, "rgba(34, 197, 94, 0)");
				}
				
				ctx.fillStyle = glowGradient;
				ctx.beginPath();
				ctx.arc(intersectionPoint.x, intersectionPoint.y, 8, 0, Math.PI * 2);
				ctx.fill();
				
				// Inner circle
				ctx.beginPath();
				ctx.fillStyle = normalizedDistance < 0.3 ? "#ef4444" : 
							   normalizedDistance < 0.6 ? "#fbbf24" : "#22c55e";
				ctx.arc(intersectionPoint.x, intersectionPoint.y, 4, 0, Math.PI * 2);
				ctx.fill();
				
				// White center dot
				ctx.beginPath();
				ctx.fillStyle = "#ffffff";
				ctx.arc(intersectionPoint.x, intersectionPoint.y, 2, 0, Math.PI * 2);
				ctx.fill();
				
				// Distance label (optional, for debugging)
				if (normalizedDistance < 0.5) {
					ctx.fillStyle = "#ffffff";
					ctx.font = "10px 'Segoe UI', sans-serif";
					ctx.textAlign = "center";
					ctx.textBaseline = "bottom";
					ctx.strokeStyle = "#000000";
					ctx.lineWidth = 3;
					ctx.strokeText(Math.round(distance).toString(), intersectionPoint.x, intersectionPoint.y - 12);
					ctx.fillText(Math.round(distance).toString(), intersectionPoint.x, intersectionPoint.y - 12);
				}
			} else {
				// No intersection - draw a subtle indicator at ray end
				ctx.beginPath();
				ctx.fillStyle = "rgba(34, 197, 94, 0.3)";
				ctx.arc(rayEnd.x, rayEnd.y, 3, 0, Math.PI * 2);
				ctx.fill();
			}
			
			// Draw ray origin indicator (at car position)
			ctx.beginPath();
			ctx.fillStyle = "rgba(59, 130, 246, 0.6)";
			ctx.arc(start.x, start.y, 3, 0, Math.PI * 2);
			ctx.fill();
		}
	}
}
