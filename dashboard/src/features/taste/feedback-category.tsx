"use client";

import { useId, useState } from "react";
import { tasteCategories } from "@/domain/creative-taste";

type Category = typeof tasteCategories[number];

export function FeedbackCategory({ initialCategory, initialRule }: {
  initialCategory?: Category;
  initialRule?: string;
}) {
  const id = useId();
  const [category, setCategory] = useState<Category>(initialCategory ?? tasteCategories[0]);
  const [rule, setRule] = useState(category === "Camera" ? initialRule ?? "" : "");

  return <>
    <div className="field">
      <label htmlFor={id}>Category</label>
      <select id={id} name="category" value={category} onChange={event => {
        const next = event.target.value as Category;
        setCategory(next);
        if (next !== "Camera") setRule("");
      }}>
        {tasteCategories.map(value => <option key={value}>{value}</option>)}
      </select>
    </div>
    <div className="field">
      <label htmlFor={id + "-rule"}>Creative regression check</label>
      <select id={id + "-rule"} name="regressionCheck" value={rule} disabled={category !== "Camera"}
        aria-describedby={id + "-hint"} onChange={event => setRule(event.target.value)}>
        <option value="">None (review manually)</option>
        <option value="CONTINUOUS_CAMERA">Continuous camera motion</option>
      </select>
      <small id={id + "-hint"}>Available for Camera decisions. Changing category clears the rule.</small>
    </div>
  </>;
}
