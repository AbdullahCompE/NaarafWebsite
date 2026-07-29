import { useTransition } from "../providers/TransitionProvider";

export default function TransitionLink({ to, children, ...props }) {
  const { navigateWithTransition } = useTransition();
  return (
    <a
      href={to}
      onClick={(e) => {
        e.preventDefault();
        navigateWithTransition(to);
      }}
      {...props}
    >
      {children}
    </a>
  );
}
