"""The recorded pre-pickup fault condition, isolated for offline replay."""
import engine

class EmptyJob(engine.Job):
    def __init__(self,limit):
        super().__init__(0)  # Disable head detachment for every session in this condition.
        self.schedule=limit

    async def step(self,op,loc,v):
        if (op=='pick_up_tips' and len(self.deliveries)==1 and self.mount is None
            and (self.schedule is None or self.drops<self.schedule)
            and self.rack.get_item(loc).tracker.has_tip):
            # 'used' is the base class's ledger of empty positions. The event log
            # distinguishes an unoccupied slot from a successful pickup.
            self.rack.get_item(loc).tracker.remove_tip(commit=True)
            self.used.append(loc)
            self.drops+=1
            try:
                await super().step(op,loc,v)
            except engine.NoTipError:
                raise
            raise AssertionError('Expected PyLabRobot to reject the empty position')
        return await super().step(op,loc,v)
