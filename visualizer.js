class Visualizer{
	static drawNetwork(ctx,network,time=0){
	// Clear with gradient background
	const gradient = ctx.createLinearGradient(0, 0, ctx.canvas.width, ctx.canvas.height);
	gradient.addColorStop(0, "#0f172a");
	gradient.addColorStop(1, "#1e293b");
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
	
	const margin=60;
	const left=margin;
	const top=margin;
	const width=ctx.canvas.width-margin*2;
	const height=ctx.canvas.height-margin*2;

	const levelHeight=height/network.levels.length;

	// Draw layer labels
	ctx.fillStyle = "#94a3b8";
	ctx.font = "bold 13px 'Segoe UI', sans-serif";
	ctx.textAlign = "left";
	ctx.textBaseline = "top";
	
	for(let i=network.levels.length-1;i>=0;i--){
		const levelTop=top+
			lerp(
				height-levelHeight,
				0,
				network.levels.length==1
				?0.5
				:i/(network.levels.length-1)
			);
		
		// Layer label
		const layerName = i === network.levels.length - 1 ? "Output" : 
						i === 0 ? "Input (Sensors)" : `Hidden ${network.levels.length - 1 - i}`;
		ctx.fillStyle = "#64748b";
		ctx.fillRect(left - 55, levelTop - 2, 50, 20);
		ctx.fillStyle = "#f1f5f9";
		ctx.fillText(layerName, left - 52, levelTop + levelHeight / 2 - 6);

		// Input labels for sensor rays
		const inputLabels = i === 0 ? 
			Array.from({length: network.levels[0].inputs.length}, (_, idx) => {
				const angle = idx === 0 ? "Left" : idx === network.levels[0].inputs.length - 1 ? "Right" : "Center";
				return angle;
			}) : [];

		// Output labels adapt to number of neurons (supporting boost/acceleration)
		const outputLabels = i==network.levels.length-1
			? Visualizer.#getOutputLabels(network.levels[i].outputs.length)
			: [];
		
		Visualizer.drawLevel(ctx,network.levels[i],
			left,levelTop,
			width,levelHeight,
			outputLabels,
			time,
			inputLabels
		);
	}
	}

	static drawLevel(ctx,level,left,top,width,height,outputLabels,time=0,inputLabels=[]){
	const right=left+width;
	const bottom=top+height;

	const {inputs,outputs,weights,biases}=level;
	const nodeRadius=16;
	const minLineWidth = 0.5;
	const maxLineWidth = 3;
	
	// Draw connections with varying opacity and width based on weight
	for(let i=0;i<inputs.length;i++){
		for(let j=0;j<outputs.length;j++){
			const weight = weights[i][j];
			const absWeight = Math.abs(weight);
			const normalizedWeight = Math.min(absWeight, 1);
			
			// Line width based on weight magnitude
			const lineWidth = lerp(minLineWidth, maxLineWidth, normalizedWeight);
			
			// Animated pulse effect for active connections
			const pulse = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * 0.01 + i * 0.1 + j * 0.1));
			const alpha = Math.min(normalizedWeight * pulse, 0.8);
			
			const startX = Visualizer.#getNodeX(inputs,i,left,right);
			const startY = bottom;
			const endX = Visualizer.#getNodeX(outputs,j,left,right);
			const endY = top;
			
			// Color based on weight sign and magnitude
			if (weight > 0) {
				// Positive weights - green/cyan gradient
				const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
				gradient.addColorStop(0, `rgba(34, 197, 94, ${alpha})`);
				gradient.addColorStop(1, `rgba(6, 182, 212, ${alpha})`);
				ctx.strokeStyle = gradient;
			} else {
				// Negative weights - red/orange gradient
				const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
				gradient.addColorStop(0, `rgba(239, 68, 68, ${alpha})`);
				gradient.addColorStop(1, `rgba(249, 115, 22, ${alpha})`);
				ctx.strokeStyle = gradient;
			}
			
			ctx.beginPath();
			ctx.moveTo(startX, startY);
			ctx.lineTo(endX, endY);
			ctx.lineWidth = lineWidth;
			ctx.stroke();
		}
	}
	
	// Draw input nodes
	for(let i=0;i<inputs.length;i++){
		const x=Visualizer.#getNodeX(inputs,i,left,right);
		const activation = inputs[i];
		const absActivation = Math.abs(activation);
		
		// Outer glow for active nodes
		if (absActivation > 0.1) {
			const glowGradient = ctx.createRadialGradient(x, bottom, 0, x, bottom, nodeRadius * 2);
			glowGradient.addColorStop(0, `rgba(59, 130, 246, ${absActivation * 0.3})`);
			glowGradient.addColorStop(1, "rgba(59, 130, 246, 0)");
			ctx.fillStyle = glowGradient;
			ctx.beginPath();
			ctx.arc(x, bottom, nodeRadius * 2, 0, Math.PI * 2);
			ctx.fill();
		}
		
		// Node background
		ctx.beginPath();
		ctx.arc(x, bottom, nodeRadius, 0, Math.PI * 2);
		ctx.fillStyle = "#1e293b";
		ctx.fill();
		ctx.strokeStyle = "#475569";
		ctx.lineWidth = 2;
		ctx.stroke();
		
		// Activation fill
		ctx.beginPath();
		ctx.arc(x, bottom, nodeRadius * 0.7, 0, Math.PI * 2);
		const activationColor = activation > 0 
			? `rgba(34, 197, 94, ${absActivation})`
			: `rgba(239, 68, 68, ${absActivation})`;
		ctx.fillStyle = activationColor;
		ctx.fill();
		
		// Activation value text
		if (absActivation > 0.3) {
			ctx.fillStyle = "#ffffff";
			ctx.font = "10px 'Segoe UI', sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(activation.toFixed(2), x, bottom);
		}
		
		// Input label
		if (inputLabels[i] !== undefined) {
			ctx.fillStyle = "#94a3b8";
			ctx.font = "10px 'Segoe UI', sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "top";
			ctx.fillText(inputLabels[i], x, bottom + nodeRadius + 6);
		}
	}
	
	// Draw output nodes
	for(let i=0;i<outputs.length;i++){
		const x=Visualizer.#getNodeX(outputs,i,left,right);
		const activation = outputs[i];
		const bias = biases[i];
		const absActivation = Math.abs(activation);
		
		// Outer glow for active nodes
		if (absActivation > 0.1) {
			const glowGradient = ctx.createRadialGradient(x, top, 0, x, top, nodeRadius * 2.5);
			const glowColor = activation > 0 ? "rgba(34, 197, 94" : "rgba(239, 68, 68";
			glowGradient.addColorStop(0, `${glowColor}, ${absActivation * 0.4})`);
			glowGradient.addColorStop(1, `${glowColor}, 0)`);
			ctx.fillStyle = glowGradient;
			ctx.beginPath();
			ctx.arc(x, top, nodeRadius * 2.5, 0, Math.PI * 2);
			ctx.fill();
		}
		
		// Node background
		ctx.beginPath();
		ctx.arc(x, top, nodeRadius, 0, Math.PI * 2);
		ctx.fillStyle = "#1e293b";
		ctx.fill();
		ctx.strokeStyle = "#475569";
		ctx.lineWidth = 2;
		ctx.stroke();
		
		// Bias indicator (outer ring)
		ctx.beginPath();
		ctx.arc(x, top, nodeRadius * 0.9, 0, Math.PI * 2);
		const biasColor = bias > 0 
			? `rgba(34, 197, 94, ${Math.min(Math.abs(bias), 1) * 0.6})`
			: `rgba(239, 68, 68, ${Math.min(Math.abs(bias), 1) * 0.6})`;
		ctx.strokeStyle = biasColor;
		ctx.lineWidth = 3;
		ctx.stroke();
		
		// Activation fill
		ctx.beginPath();
		ctx.arc(x, top, nodeRadius * 0.65, 0, Math.PI * 2);
		const activationColor = activation > 0 
			? `rgba(34, 197, 94, ${absActivation})`
			: `rgba(239, 68, 68, ${absActivation})`;
		ctx.fillStyle = activationColor;
		ctx.fill();
		
		// Output label
		const labelData = outputLabels[i];
		if(labelData){
			const icon = typeof labelData === "object" ? (labelData.icon || "") : labelData;
			const labelText = typeof labelData === "object" ? (labelData.text || "") : labelData;
			const isBoost = icon === "⚡" || labelText.toLowerCase().includes("boost") || labelText.toLowerCase().includes("accel.");
			
			ctx.fillStyle = isBoost ? "#fbbf24" : "#f1f5f9";
			ctx.strokeStyle = "#0f172a";
			ctx.font = "bold 14px 'Segoe UI', sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.lineWidth = 2;
			ctx.fillText(icon, x, top);
			ctx.strokeText(icon, x, top);

			if (labelText) {
				ctx.font = "10px 'Segoe UI', sans-serif";
				ctx.fillStyle = isBoost ? "#fbbf24" : "#cbd5e1";
				ctx.textBaseline = "top";
				// Move the text slightly lower so it doesn't overlap the activation value
				ctx.fillText(labelText, x, top + nodeRadius + 15);
			}
		}
		
		// Activation value (small text below)
		if (absActivation > 0.2) {
			ctx.fillStyle = "#cbd5e1";
			ctx.font = "9px 'Segoe UI', sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "top";
			ctx.fillText(activation.toFixed(2), x, top + nodeRadius + 4);
		}
	}
	}

	static #getNodeX(nodes,index,left,right){
	return lerp(
		left,
		right,
		nodes.length==1
			?0.5
			:index/(nodes.length-1)
	);
	}

	static #getOutputLabels(count){
	const defaultLabels=[
		{icon:'↑',text:'Forward'},
		{icon:'←',text:'Left'},
		{icon:'→',text:'Right'},
		{icon:'↓',text:'Reverse'},
		{icon:'⚡',text:'Accel.'}
	];
	const labels=[];
	for(let i=0;i<count;i++){
		labels.push(defaultLabels[i] || {icon:`O${i+1}`,text:`O${i+1}`});
	}
	return labels;
	}
}