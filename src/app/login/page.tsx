import type { Metadata } from "next";
import { Timer } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Timer className="size-5" />
            Life Tracker
          </CardTitle>
          <CardDescription>Entre com seu e-mail para receber um link de acesso.</CardDescription>
        </CardHeader>
        <CardContent>
          {isSupabaseConfigured ? (
            <LoginForm />
          ) : (
            <p className="text-sm text-muted-foreground">
              Supabase não configurado. Preencha o <code>.env.local</code> (veja o README).
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
