import { createPersonAction } from "@/lib/actions";
import { copy } from "@/lib/i18n";
import { Field, SelectInput } from "@/components/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function AddPersonDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button className="rounded-full px-4 font-bold" />}>
        {copy.people.add}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.people.addTitle}</DialogTitle>
          <DialogDescription>{copy.people.photoHint}</DialogDescription>
        </DialogHeader>
        <form action={createPersonAction} className="grid gap-3">
          <Field label={copy.people.name}>
            <Input name="name" required className="h-9" />
          </Field>
          <Field label={copy.people.role}>
            <SelectInput name="role" defaultValue="consultant">
              <option value="consultant">{copy.roles.consultant}</option>
              <option value="trainer">{copy.roles.trainer}</option>
              <option value="both">{copy.roles.both}</option>
            </SelectInput>
          </Field>
          <Field label={copy.people.email}>
            <Input name="email" type="email" required className="h-9" />
          </Field>
          <Field label={copy.people.photo} hint={copy.people.photoHint}>
            <Input name="photo_url" type="url" className="h-9" placeholder="https://" />
          </Field>
          <Field label={copy.people.notes}>
            <Textarea name="notes" />
          </Field>
          <Button type="submit" className="rounded-full font-bold">
            {copy.actions.create}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
