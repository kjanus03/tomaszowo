#!/bin/sh
# Same eight places before and after a change of the picture: tools/look.sh out-prefix   (needs the built page on port 4199)
at() { echo "Object.assign(__game.bike,{x:$1,y:$2,heading:$3,vf:0,vs:0,z:__game.world.floor($1,$2)})"; }
DONE=hangar BRANCH=kamil node tools/shoot.mjs "$1" "$(at -20 20 0)" 3500 "$(at 108 3 -1.25)" 2500 "$(at 253.3 -262 0.3)" 2500 "$(at 493 170 -0.2)" 2500 "$(at 489 258 -0.1)" 2500 "$(at 436 484 -0.2)" 2500 "$(at -330 -110 -1.5)" 2500 "$(at -10 33 0.3);;+KeyW" 2600
