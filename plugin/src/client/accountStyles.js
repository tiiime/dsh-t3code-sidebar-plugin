export const ACCOUNT_STYLES = `
.dsh-account-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0 2px;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
}

.dsh-account-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex: none;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent);
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsh-account-avatar:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);
}

.dsh-account-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.dsh-account-initial {
  font-size: 10px;
  font-weight: 700;
  color: var(--dsw-alias-label-primary);
}

.dsh-account-name {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.dsh-account-name:hover {
  color: var(--dsw-alias-label-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.dsh-account-settings {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsh-account-settings:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}

.dsh-account-t3 {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 26px;
  flex: none;
  margin-left: auto;
  padding: 0 7px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.dsh-account-t3:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  color: var(--dsw-alias-label-primary);
}

.dsh-account-t3:focus-visible,
.dsh-account-settings:focus-visible,
.dsh-account-avatar:focus-visible,
.dsh-account-name:focus-visible {
  outline: 2px solid var(--dsw-alias-border-accent, var(--dsw-alias-label-primary));
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .dsh-account-avatar,
  .dsh-account-name,
  .dsh-account-t3 {
    transition: none;
  }
}
`