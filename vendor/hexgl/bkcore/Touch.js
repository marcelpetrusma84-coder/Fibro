/*
 * Thumbs for HexGL: the left half of the race screen steers, the right half is the throttle.
 * Pulling the steering thumb further out adds the air brake on that side, as Q and E do.
 *
 * ShipControls reads bkcore.touch on every frame. The two hexagons on screen (#pads) only show what the thumbs do:
 * a thumb may land anywhere on its half. Any key or mouse press puts the hexagons away again.
 *
 * Stekky (29 dec 2026): setTilt(-1..1) steers by tilting the phone (kantelsturen.js). The left half is then the air brake:
 * in a corner on the inside, going straight on both sides. A button with data-gas keeps the throttle on while you press it.
 */
var bkcore = bkcore || {};

bkcore.touch = { steer: 0, gas: false, left: false, right: false, tilt: null, release: function() {}, setTilt: function(v) { bkcore.touch.tilt = v; } };

(function() {
	'use strict';

	var DEAD = 4;	// px a resting thumb may move
	var FULL = 42;	// px to full lock
	var AIR = 62;	// px to the air brake
	var EDGE = 26;	// a thumb that lands closer to the screen's edge than this counts as here

	var state = bkcore.touch;
	// Stekky (25 dec 2026): koppel(stage, steerPad, knob, goPad) zodra het scherm er is; geeft een functie om los te koppelen
	state.koppel = function(stage, steerPad, knob, goPad)
	{
	var steerId = null, startX = 0, x = 0, gas = {};

	function sync()
	{
		var dx = steerId === null ? 0 : x - startX;
		// less room to the left of the thumb than a full pull needs: shorter pulls do
		var room = dx < 0 ? Math.min(1, startX * 0.9 / AIR) : 1;
		var d = Math.abs(dx);
		var pull = d <= DEAD ? 0 : Math.min(1, (d - DEAD) / (FULL * room - DEAD));
		state.steer = dx < 0 ? -pull : pull;
		state.left = dx < -AIR * room;
		state.right = dx > AIR * room;
		state.gas = Object.keys(gas).length > 0;
		if(state.tilt !== null)
		{
			state.steer = state.tilt;
			state.left = steerId !== null && state.tilt < 0.15;
			state.right = steerId !== null && state.tilt > -0.15;
		}

		knob.style.transform = 'translateX(' + (state.steer * 22) + 'px)';
		steerPad.classList.toggle('on', steerId !== null);
		steerPad.classList.toggle('air', state.left || state.right);
		goPad.classList.toggle('on', state.gas);
	}

	function lift(e)
	{
		if(e.pointerId === steerId) steerId = null;
		else if(gas[e.pointerId]) delete gas[e.pointerId];
		else return;
		sync();
	}

	state.setTilt = function(v)
	{
		state.tilt = v;
		sync();
	};

	state.release = function()
	{
		steerId = null;
		gas = {};
		sync();
	};

	function down(e)
	{
		if(e.pointerType === 'mouse') return;
		var button = e.target.closest('button');
		if(button && !button.hasAttribute('data-gas')) return;
		if(e.clientX >= window.innerWidth / 2) gas[e.pointerId] = true;
		else if(steerId === null)
		{
			steerId = e.pointerId;
			startX = Math.max(EDGE, e.clientX);
			x = startX;
		}
		sync();
	}
	function move(e)
	{
		if(e.pointerId !== steerId) return;
		x = e.clientX;
		sync();
	}
	// geen inzoomen, vergrootglas of tekst kiezen als er meer vingers op het scherm staan
	function still(e) { if(e.cancelable && !e.target.closest('button')) e.preventDefault(); }
	stage.addEventListener('touchstart', still, { passive: false });
	stage.addEventListener('pointerdown', down);
	window.addEventListener('pointermove', move);
	window.addEventListener('pointerup', lift);
	window.addEventListener('pointercancel', lift);
	window.addEventListener('blur', state.release);

	// What the player holds decides which hints and controls show: a finger, or keys and a mouse.
	function thumbs(on) { stage.classList.toggle('touch', on); }
	function opVinger(e) { thumbs(e.pointerType !== 'mouse'); }
	function opToets() { thumbs(false); }
	thumbs(window.matchMedia('(hover: none) and (pointer: coarse)').matches);
	window.addEventListener('pointerdown', opVinger, true);
	window.addEventListener('keydown', opToets, true);
	return function()
	{
		state.release();
		stage.removeEventListener('touchstart', still);
		stage.removeEventListener('pointerdown', down);
		window.removeEventListener('pointermove', move);
		window.removeEventListener('pointerup', lift);
		window.removeEventListener('pointercancel', lift);
		window.removeEventListener('blur', state.release);
		window.removeEventListener('pointerdown', opVinger, true);
		window.removeEventListener('keydown', opToets, true);
	};
	};
})();
