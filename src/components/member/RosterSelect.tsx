"use client";

import { useRef } from "react";

export type RosterOption = { id: string; name: string; cohort: number; email: string | null };

// 공개 명단에서 사람을 고르면 같은 폼의 이름·기수·이메일 칸을 채운다.
// keepExisting이면(승인 정보 수정) 이미 적힌 이름·기수는 두고 빈칸만 채운다.
// 이메일은 공개용 연락처라 로그인에 쓸 주소와 다를 수 있으므로, 직접 입력한 값은 덮어쓰지 않는다.
export function RosterSelect({ options, label, noneLabel, defaultValue = "", className, keepExisting = false }: {
  options: RosterOption[]; label: string; noneLabel: string; defaultValue?: string; className: string; keepExisting?: boolean;
}) {
  const filled = useRef<Record<string, string>>({});

  function fill(select: HTMLSelectElement) {
    const person = options.find((option) => option.id === select.value);
    const put = (name: string, value: string, overwrite: boolean) => {
      const input = select.form?.elements.namedItem(name);
      if (!(input instanceof HTMLInputElement)) return;
      // 앞서 자동으로 채운 값은 직접 입력한 값이 아니므로 다른 사람을 고르면 바꾼다.
      if (!overwrite && input.value.trim() && input.value !== filled.current[name]) return;
      input.value = filled.current[name] = value;
    };
    put("name", person?.name ?? "", Boolean(person) && !keepExisting);
    put("cohort", person ? String(person.cohort) : "", Boolean(person) && !keepExisting);
    // 앞서 고른 사람의 이메일이 남아 엉뚱한 사람에게 초대가 가지 않도록 함께 비운다.
    put("email", person?.email ?? "", false);
  }

  return (
    <label className="col-span-full flex flex-col gap-2 text-sm">{label}
      <select name="rosterId" defaultValue={defaultValue} className={className} onChange={(event) => fill(event.currentTarget)}>
        <option value="">{noneLabel}</option>
        {options.map((person) => (
          <option key={person.id} value={person.id}>{person.cohort} · {person.name}</option>
        ))}
      </select>
    </label>
  );
}
