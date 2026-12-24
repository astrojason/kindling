import * as AppleAuthentication from "expo-apple-authentication";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import { useAuth } from "../lib/auth-context";
import { radius, useTheme } from "../lib/theme";
import { Card, Button, LinkText } from "../components/ui";
import { EmailSignInScreen } from "./EmailSignInScreen";
import { openLink } from "../lib/openLink";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

const FEATURES = [
  {
    title: "A new topic every day",
    body: "Each day brings one short, AI-written lesson on a specific, narrow topic — never a broad overview you’ve seen before.",
  },
  {
    title: "A quick comprehension check",
    body: "A 3-question quiz right after the lesson checks what stuck, with a short explanation for each answer.",
  },
  {
    title: "Dozens of categories to explore",
    body: `From ${Object.values(CATEGORIES).slice(0, 3).join(", ")}, and many more.`,
  },
  {
    title: "Your streak, tracked",
    body: "Come back daily and Kindling keeps count, so your learning habit builds visible momentum.",
  },
];

export function SignInScreen() {
  const theme = useTheme();
  const isDark = useColorScheme() === "dark";
  const { signIn, signInApple, error } = useAuth();
  const [emailSignIn, setEmailSignIn] = useState(false);

  if (emailSignIn) return <EmailSignInScreen onBack={() => setEmailSignIn(false)} />;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Image source={require("../../assets/icon.png")} accessibilityIgnoresInvertColors style={styles.mark} />
      <Text style={[styles.title, { color: theme.fgStrong }]}>Kindling</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 16, textAlign: "center", marginTop: 12, marginBottom: 28 }}>
        One short, AI-generated lesson a day — plus a quick quiz to check what stuck — so a five-minute habit
        turns into real, remembered knowledge.
      </Text>

      {FEATURES.map((f) => (
        <Card key={f.title} style={styles.feature}>
          <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "600" }}>{f.title}</Text>
          <Text style={{ color: theme.fgMuted, fontSize: 13, marginTop: 6 }}>{f.body}</Text>
        </Card>
      ))}

      <Card style={styles.signIn}>
        <Text style={{ color: theme.fgMuted, fontSize: 13, textAlign: "center", marginBottom: 20 }}>
          Kindling is currently invite-only. Sign in to request access — you&apos;ll be
          able to use the app as soon as it&apos;s approved.
        </Text>
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={
            isDark
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={8}
          style={styles.appleButton}
          onPress={signInApple}
        />
        <Button title="Sign in with Google" onPress={signIn} />
        <View style={styles.emailLink}>
          <LinkText title="Sign in with email" onPress={() => setEmailSignIn(true)} />
        </View>
        {error && <Text style={{ color: theme.rust, fontSize: 13, marginTop: 14, textAlign: "center" }}>{error}</Text>}
        {API_BASE_URL && (
          <Text style={{ color: theme.fgMuted, fontSize: 11, marginTop: 18, textAlign: "center" }}>
            By signing in you agree to the{" "}
            <Text style={{ color: theme.accent }} onPress={() => void openLink(`${API_BASE_URL}/terms`)}>
              Terms of Service
            </Text>{" "}
            and{" "}
            <Text style={{ color: theme.accent }} onPress={() => void openLink(`${API_BASE_URL}/privacy`)}>
              Privacy Policy
            </Text>
            .
          </Text>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  mark: { width: 88, height: 88, borderRadius: radius.lg, alignSelf: "center", marginBottom: 16 },
  scroll: { padding: 20, paddingTop: 48, paddingBottom: 48 },
  title: { fontSize: 30, fontWeight: "700", textAlign: "center" },
  feature: { marginBottom: 12 },
  signIn: { marginTop: 12, alignItems: "center" },
  emailLink: { marginTop: 16 },
  appleButton: { width: "100%", height: 44, marginBottom: 12 },
});
