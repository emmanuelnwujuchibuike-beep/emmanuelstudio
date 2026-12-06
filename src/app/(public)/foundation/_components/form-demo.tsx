"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { emailSchema, requiredText } from "@/lib/validation";

const demoSchema = z.object({
  name: requiredText("Name", 120),
  email: emailSchema,
  service: z.string().min(1, "Choose a service"),
  message: requiredText("Message", 2000).min(20, "Tell us a little more (20+ characters)"),
});

type DemoValues = z.infer<typeof demoSchema>;

/** Demonstrates React Hook Form + Zod + the field components. No network. */
export function FormDemo() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DemoValues>({
    resolver: zodResolver(demoSchema),
    defaultValues: { name: "", email: "", service: "", message: "" },
    mode: "onTouched",
  });

  const onSubmit = async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    setSubmitted(true);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-component md:grid-cols-2">
      <Field label="Full name" required error={errors.name?.message}>
        {(a11y) => <Input autoComplete="name" placeholder="Ada Lovelace" {...a11y} {...register("name")} />}
      </Field>
      <Field label="Email" required error={errors.email?.message}>
        {(a11y) => (
          <Input type="email" autoComplete="email" placeholder="you@company.com" {...a11y} {...register("email")} />
        )}
      </Field>
      <Field
        label="Service"
        required
        hint="Select fields use the native control for accessibility."
        error={errors.service?.message}
        className="md:col-span-2"
      >
        {(a11y) => (
          <Select placeholder="Choose a service" {...a11y} {...register("service")}>
            <option value="product">Digital product</option>
            <option value="consulting">Technology consulting</option>
            <option value="engineering">Engineering partnership</option>
          </Select>
        )}
      </Field>
      <Field label="Message" required error={errors.message?.message} className="md:col-span-2">
        {(a11y) => <Textarea placeholder="Describe the project…" {...a11y} {...register("message")} />}
      </Field>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <Button type="submit" loading={isSubmitting}>
          Validate &amp; submit
        </Button>
        {submitted ? (
          <p role="status" className="type-body-sm inline-flex items-center gap-2 text-success">
            <Check className="size-4" aria-hidden /> Valid — nothing was sent (demo only).
          </p>
        ) : null}
      </div>
    </form>
  );
}
