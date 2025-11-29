class Controls {
	constructor(type) {
		this.forward = false;
		this.left = false;
		this.right = false;
		this.reverse = false;
		this.boost = false;

		switch(type){
			case "KEYS":
				this.#addKeyboardListeners();
				break;
			case "DUMMY":
				this.forward = true; // Traffic cars move forward automatically
				break;
		}

	}

	#addKeyboardListeners() {
		document.onkeydown = (event) => {
			if (event.key == "ArrowUp" || event.key == "w")
				this.forward = true;
			if (event.key == "ArrowDown" || event.key == "s")
				this.reverse = true;
			if (event.key == "ArrowLeft" || event.key == "a")
				this.left = true;
			if (event.key == "ArrowRight" || event.key == "d")
				this.right = true;
			if (event.key == " ")
				this.boost = true;

			// console.table(this)
		}
		document.onkeyup = (event) => {
			if (event.key == "ArrowUp" || event.key == "w")
				this.forward = false;
			if (event.key == "ArrowDown" || event.key == "s")
				this.reverse = false;
			if (event.key == "ArrowLeft" || event.key == "a")
				this.left = false;
			if (event.key == "ArrowRight" || event.key == "d")
				this.right = false;
			if (event.key == " ")
				this.boost = false;
			// console.table(this);
		}
	}
}