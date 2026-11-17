import ReviewClient from "./ReviewClient";

export const metadata = { title: "작문 검토" };

export default async function WritingReviewPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return <ReviewClient id={id} />;
}
