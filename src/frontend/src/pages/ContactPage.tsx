import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSubmitContact } from "@/hooks/useBackend";
import { Mail, MessageSquare, Send, User } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function ContactPage() {
  useEffect(() => {
    document.title = "Contact — Dragon Wind";
  }, []);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [optedIn, setOptedIn] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submitM = useSubmitContact();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim() || !message.trim()) {
      toast.error("Something went wrong. Please try again.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast.error("Something went wrong. Please try again.");
      return;
    }
    submitM.mutate(
      {
        firstName: firstName.trim(),
        email: email.trim(),
        message: message.trim(),
        optedIn,
      },
      {
        onSuccess: () => {
          setSubmitted(true);
          setFirstName("");
          setEmail("");
          setMessage("");
          setOptedIn(false);
          toast.success("Sent!");
        },
        onError: (err: Error) => {
          toast.error(err.message || "Something went wrong. Please try again.");
        },
      },
    );
  };

  return (
    <div className="container py-12" data-ocid="contact.page">
      <div className="mx-auto max-w-xl">
        <h1 className="font-display text-3xl font-bold text-primary">
          Contact
        </h1>
        <p className="mt-2 text-sm text-primary/80">
          Get in touch with the Dragon Wind team
        </p>

        {submitted ? (
          <div
            className="mt-8 rounded-lg border border-accent bg-card p-8 text-center"
            data-ocid="contact.success_state"
          >
            <Send className="mx-auto size-8 text-accent" />
            <h2 className="mt-4 font-display text-xl font-semibold text-primary">
              Message sent!
            </h2>
            <p className="mt-2 text-sm text-primary/80">
              Thanks for reaching out. We will get back to you soon.
            </p>
            <Button
              className="mt-6 border border-accent bg-accent text-background hover:bg-accent/90"
              onClick={() => setSubmitted(false)}
              data-ocid="contact.send_another_button"
            >
              Send another message
            </Button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 flex flex-col gap-5"
            data-ocid="contact.form"
          >
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="contact-first-name"
                className="text-sm font-medium text-primary"
              >
                <User className="mr-1.5 inline size-3.5" />
                Name
              </Label>
              <Input
                id="contact-first-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Your name"
                required
                className="border-border bg-card text-foreground placeholder:text-muted-foreground"
                data-ocid="contact.first_name_input"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="contact-email"
                className="text-sm font-medium text-primary"
              >
                <Mail className="mr-1.5 inline size-3.5" />
                Email
              </Label>
              <Input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="border-border bg-card text-foreground placeholder:text-muted-foreground"
                data-ocid="contact.email_input"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="contact-message"
                className="text-sm font-medium text-primary"
              >
                <MessageSquare className="mr-1.5 inline size-3.5" />
                Message
              </Label>
              <textarea
                id="contact-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us more..."
                required
                rows={5}
                className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                data-ocid="contact.message_textarea"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={optedIn}
                onChange={(e) => setOptedIn(e.target.checked)}
                className="size-4 rounded border-border accent-accent"
                data-ocid="contact.opt_in_checkbox"
              />
              <span className="text-sm text-primary/90">
                I would like to receive broadcasts and updates.
              </span>
            </label>

            <Button
              type="submit"
              disabled={submitM.isPending}
              className="mt-2 w-full border border-accent bg-accent text-background hover:bg-accent/90 sm:w-auto"
              data-ocid="contact.submit_button"
            >
              <Send className="mr-1.5 size-4" />
              {submitM.isPending ? "Sending..." : "Send"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
