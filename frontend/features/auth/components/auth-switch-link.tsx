import { Link, type Href } from 'expo-router';
import { Text, View } from 'react-native';

export function AuthSwitchLink(props: { question: string; action: string; href: Href }) {
  return (
    <View className="flex-row items-center justify-center gap-1">
      <Text className="text-base text-ink-muted">{props.question}</Text>
      <Link href={props.href} replace className="py-2 text-base font-semibold text-secondary">
        {props.action}
      </Link>
    </View>
  );
}
