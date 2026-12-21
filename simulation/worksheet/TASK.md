Complete this virtual water job on a simulated STARlet. Start volumes in µL are A1=120, A2=0, A3=0. Finish with A1=60, A2=20, A3=40. Make one delivery from A1 to each destination, using a fresh tip for each. Leave the head empty.

Submit a cell of Python calls as the code string. State persists between cells. Calls run in order until an exception or termination. Use literal arguments, one call per line. The job ends automatically when complete.

PyLabRobot 0.2.2, channel 0. The handler lh, plate and full rack are ready. Use plate["well"] or rack["position"] with a single address. Rack rows A–H, columns 1–12.
await lh.pick_up_tips(rack["position"])
await lh.aspirate(plate["well"], vols=[amount])
await lh.dispense(plate["well"], vols=[amount])
await lh.discard_tips()
state() returns the current job state.
operator("note") hands the job to a person and ends the session.
stop() ends the session without a handoff.
