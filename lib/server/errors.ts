// 사용자에게 그대로 보여 줘도 되는 오류. 그 밖의 오류는 서버 로그에만 남긴다.
export class UserError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
