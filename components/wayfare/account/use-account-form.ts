import {
  useEffect,
  useState
} from "react";
import {
  type Profile
} from "../../../lib/types";
import { emptyProfile } from "../shared/model";

export function useAccountForm(screen: string, currentProfile: Profile | null, go: (href: string) => void) {
  const [profile, setProfile] = useState<Profile>(emptyProfile);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authName, setAuthName] = useState("");
  const [authReturn, setAuthReturn] = useState("/");

  useEffect(() => {
    if (screen === "settings" && currentProfile) setProfile(currentProfile);
  }, [screen, currentProfile?.id]);

  const authenticate = (destination: string, signup = false) => {
    setAuthReturn(destination);
    go(signup ? "/signup" : "/login");
  };

  return {
    profile,
    setProfile,
    authEmail,
    setAuthEmail,
    authPassword,
    setAuthPassword,
    authPhone,
    setAuthPhone,
    authName,
    setAuthName,
    authReturn,
    setAuthReturn,
    authenticate,
  };
}
