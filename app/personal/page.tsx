import { Chessboard } from "@/components/chessboard";
import Link from "next/link";
import { SkillsDirectory } from "@/components/skills-directory";
export default function PersonalPage() { return <section className="shell personal-page"><p className="eyebrow">03 / PERSONAL</p><div className="personal-intro"><h1>randall bassig <span><Link href="/personal/play" prefetch={false}>Play Me →</Link></span></h1></div><Chessboard /><SkillsDirectory /></section>; }
