import { Body, Button, Container, Head, Hr, Html, Preview, Text } from "@react-email/components";
import { brand, colors } from "@/config/theme";
import type { TrialEmail } from "./trial";

/**
 * An account email (the free trial's): a heading, a few short paragraphs and one button.
 * Same look as the Monday email, with inline styles from the theme file.
 */
const c = colors.light;
const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';

export function AccountEmail({ email }: { email: TrialEmail }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{email.preview}</Preview>
      <Body
        style={{ backgroundColor: c.background, fontFamily: font, margin: 0, padding: "24px 0" }}
      >
        <Container
          style={{
            backgroundColor: c.card,
            border: `1px solid ${c.border}`,
            borderRadius: "12px",
            maxWidth: "560px",
            padding: "28px",
          }}
        >
          <Text style={{ margin: 0, fontSize: "15px", fontWeight: 600, color: c.foreground }}>
            <span style={{ color: c.brand, fontWeight: 800 }}>—</span> {brand.name}
          </Text>
          <Text
            style={{
              margin: "20px 0 0",
              fontSize: "20px",
              lineHeight: "28px",
              fontWeight: 700,
              color: c.foreground,
            }}
          >
            {email.heading}
          </Text>
          {email.paragraphs.map((p) => (
            <Text
              key={p}
              style={{
                margin: "12px 0 0",
                fontSize: "15px",
                lineHeight: "22px",
                color: c.foreground,
              }}
            >
              {p}
            </Text>
          ))}
          <Button
            href={email.button.href}
            style={{
              marginTop: "20px",
              backgroundColor: c.primary,
              color: c["primary-foreground"],
              borderRadius: "8px",
              padding: "12px 18px",
              fontSize: "14px",
              fontWeight: 600,
            }}
          >
            {email.button.label}
          </Button>
          <Hr style={{ borderColor: c.border, margin: "28px 0 16px" }} />
          <Text
            style={{
              margin: 0,
              color: c["muted-foreground"],
              fontSize: "12px",
              lineHeight: "18px",
            }}
          >
            You get this email because it&apos;s about your {brand.name} account. It is sent once.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
